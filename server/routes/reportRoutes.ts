import express from 'express';
import fs from 'node:fs';
import { getDb } from '../config/database.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { reportRateLimiter } from '../middleware/rateLimit.ts';
import {
  evidenceUpload,
  persistValidatedEvidence,
  removeEvidenceFile,
  resolveSafeEvidencePath,
} from '../middleware/upload.ts';
import { generateId, generateReportId } from '../utils/reportId.ts';
import {
  ALLOWED_OFFER_SOURCES,
  ALLOWED_PAYMENT_PURPOSES,
  cleanText,
  sanitizeHttpUrl,
} from '../utils/validation.ts';

const router = express.Router();

interface EvidenceRow {
  id: string;
  report_id: string;
  stored_name: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

function getEvidenceList(reportDbId: string) {
  const db = getDb();
  const rows = db
    .prepare('SELECT id, report_id, original_name, mime_type, size_bytes, created_at FROM evidence_files WHERE report_id = ?')
    .all(reportDbId) as unknown as Omit<EvidenceRow, 'stored_name'>[];
  return rows;
}

// GET /api/reports — public sanitized list of admin-reviewed reports only (no reporter PII or evidence)
router.get('/', (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT
          id,
          report_id,
          company_id,
          company_name,
          job_role,
          offer_source,
          payment_requested,
          payment_amount,
          payment_purpose,
          scam_description,
          status,
          admin_notes,
          is_sample,
          created_at,
          updated_at
        FROM reports
        WHERE status IN ('verified', 'under_review', 'rejected')
        ORDER BY updated_at DESC
        LIMIT 25
      `)
      .all() as Array<Record<string, unknown>>;

    res.json({
      reports: rows.map((r) => ({
        ...r,
        payment_requested: Boolean(r.payment_requested),
        is_sample: Boolean(r.is_sample),
      })),
    });
  } catch (err) {
    console.error('Public reports error:', err);
    res.status(500).json({ error: 'Unable to load reviewed reports.' });
  }
});

// GET /api/reports/my-reports — authenticated user's own reports
router.get('/my-reports', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT * FROM reports
        WHERE user_id = ?
        ORDER BY created_at DESC
      `)
      .all(req.user!.id) as Array<Record<string, unknown>>;

    res.json({
      reports: rows.map((r) => ({
        ...r,
        payment_requested: Boolean(r.payment_requested),
        is_sample: Boolean(r.is_sample),
        evidence_files: getEvidenceList(String(r.id)),
      })),
    });
  } catch (err) {
    console.error('My reports error:', err);
    res.status(500).json({ error: 'Unable to load your submitted reports.' });
  }
});

// POST /api/reports — submit a recruitment scam report with up to 4 evidence files
router.post(
  '/',
  requireAuth,
  reportRateLimiter,
  (req: AuthenticatedRequest, res, next) => {
    evidenceUpload.array('evidence', 4)(req, res, (err) => {
      if (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : 'Invalid file upload. Upload up to 4 JPG, PNG, or PDF files (max 5 MB each).',
        });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res) => {
    let savedFiles: ReturnType<typeof persistValidatedEvidence> = [];
    try {
      const companyName = cleanText(req.body?.companyName, 160);
      const jobRole = cleanText(req.body?.jobRole, 160);
      const offerSource = cleanText(req.body?.offerSource, 40);
      const recruiterName = cleanText(req.body?.recruiterName, 120);
      const recruiterContact = cleanText(req.body?.recruiterContact, 180);
      const rawJobUrl = cleanText(req.body?.jobOfferUrl, 400);
      const paymentRequested =
        req.body?.paymentRequested === true ||
        req.body?.paymentRequested === 'true' ||
        req.body?.paymentRequested === 'Yes' ||
        req.body?.paymentRequested === '1';
      const rawAmount = Number(req.body?.paymentAmount || 0);
      const paymentAmount = paymentRequested && Number.isFinite(rawAmount) && rawAmount > 0 ? Math.min(rawAmount, 10000000) : 0;
      const paymentPurpose = paymentRequested ? cleanText(req.body?.paymentPurpose, 40) : '';
      const scamDescription = cleanText(req.body?.scamDescription, 3000);

      if (!companyName || companyName.length < 2) {
        res.status(400).json({ error: 'Company name is required.' });
        return;
      }
      if (!jobRole || jobRole.length < 2) {
        res.status(400).json({ error: 'Job role is required.' });
        return;
      }
      if (!ALLOWED_OFFER_SOURCES.includes(offerSource as (typeof ALLOWED_OFFER_SOURCES)[number])) {
        res.status(400).json({ error: 'Please select a valid job offer source.' });
        return;
      }
      const urlCheck = sanitizeHttpUrl(rawJobUrl);
      if (!urlCheck.valid) {
        res.status(400).json({ error: 'Job offer URL must start with http:// or https://.' });
        return;
      }
      if (paymentRequested && !ALLOWED_PAYMENT_PURPOSES.includes(paymentPurpose as (typeof ALLOWED_PAYMENT_PURPOSES)[number])) {
        res.status(400).json({ error: 'Please select a valid payment purpose.' });
        return;
      }
      if (!scamDescription || scamDescription.length < 20) {
        res.status(400).json({ error: 'Please provide at least 20 characters describing the suspicious job offer.' });
        return;
      }

      const files = Array.isArray(req.files) ? (req.files as Express.Multer.File[]) : [];
      if (files.length > 0) {
        savedFiles = persistValidatedEvidence(files);
      }

      const db = getDb();
      const now = new Date().toISOString();

      // Match existing company by normalized name or abbreviation/alias so reports link cleanly.
      const normalizeName = (val: string) =>
        val.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
      const normalizedSubmitted = normalizeName(companyName);
      const compactSubmitted = normalizedSubmitted.replace(/\s+/g, '');

      const candidateCompanies = db
        .prepare('SELECT id, company_name, aliases FROM companies')
        .all() as unknown as Array<{ id: string; company_name: string; aliases?: string }>;

      let matchedCompany = candidateCompanies.find((c) => {
        const cNorm = normalizeName(c.company_name);
        if (cNorm === normalizedSubmitted || cNorm.replace(/\s+/g, '') === compactSubmitted) {
          return true;
        }
        const aliasList = (c.aliases || '')
          .split(',')
          .map((a) => normalizeName(a))
          .filter(Boolean);
        return aliasList.some((a) => a === normalizedSubmitted || a.replace(/\s+/g, '') === compactSubmitted);
      });

      let linkedCompanyCreated = false;
      if (!matchedCompany) {
        // Automatically create an Under Review record (never auto-mark as fake or verified).
        const newCompanyId = generateId('comp');
        db.prepare(`
          INSERT INTO companies (
            id, company_name, aliases, website, location, industry,
            verification_status, verification_notes, verification_date,
            is_sample, created_at, updated_at
          ) VALUES (?, ?, '', '', '', 'Pending Review', 'under_review', ?, NULL, 0, ?, ?)
        `).run(
          newCompanyId,
          companyName,
          'Company record created automatically from a user-submitted recruitment report. Status is Under Review until an administrator examines the submitted information.',
          now,
          now
        );
        matchedCompany = { id: newCompanyId, company_name: companyName, aliases: '' };
        linkedCompanyCreated = true;
      } else {
        db.prepare('UPDATE companies SET updated_at = ? WHERE id = ?').run(now, matchedCompany.id);
      }

      const id = generateId('rep');
      const reportId = generateReportId();

      db.prepare(`
        INSERT INTO reports (
          id, report_id, user_id, company_id, company_name, job_role, offer_source,
          recruiter_name, recruiter_contact, job_offer_url, payment_requested,
          payment_amount, payment_purpose, scam_description, status, admin_notes,
          is_sample, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', 0, ?, ?)
      `).run(
        id,
        reportId,
        req.user!.id,
        matchedCompany.id,
        companyName,
        jobRole,
        offerSource,
        recruiterName,
        recruiterContact,
        urlCheck.url,
        paymentRequested ? 1 : 0,
        paymentAmount,
        paymentPurpose,
        scamDescription,
        now,
        now
      );

      const insertEvidence = db.prepare(`
        INSERT INTO evidence_files (id, report_id, stored_name, original_name, mime_type, size_bytes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const f of savedFiles) {
        insertEvidence.run(f.id, id, f.stored_name, f.original_name, f.mime_type, f.size_bytes, now);
      }

      const created = db.prepare('SELECT * FROM reports WHERE id = ?').get(id) as Record<string, unknown>;
      res.status(201).json({
        message: linkedCompanyCreated
          ? 'Your report has been submitted and a new Under Review company record was created for administrator review.'
          : 'Your report has been submitted successfully. Our admin team will review the information.',
        companyCreated: linkedCompanyCreated,
        companyId: matchedCompany.id,
        report: {
          ...created,
          payment_requested: Boolean(created.payment_requested),
          is_sample: false,
          evidence_files: getEvidenceList(id),
        },
      });
    } catch (err) {
      for (const f of savedFiles) {
        removeEvidenceFile(f.stored_name);
      }
      console.error('Submit report error:', err);
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to submit your report.',
      });
    }
  }
);

// GET /api/reports/:id — owner or admin only
router.get('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const db = getDb();
    const report = db
      .prepare(`
        SELECT r.*, u.name as reporter_name, u.email as reporter_email
        FROM reports r
        LEFT JOIN users u ON u.id = r.user_id
        WHERE r.id = ? OR r.report_id = ?
      `)
      .get(req.params.id, req.params.id) as Record<string, unknown> | undefined;

    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    const isOwner = report.user_id === req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: 'You do not have permission to view this report.' });
      return;
    }

    res.json({
      report: {
        ...report,
        payment_requested: Boolean(report.payment_requested),
        is_sample: Boolean(report.is_sample),
        evidence_files: getEvidenceList(String(report.id)),
      },
    });
  } catch (err) {
    console.error('Get report error:', err);
    res.status(500).json({ error: 'Unable to load report details.' });
  }
});

// GET /api/reports/:id/evidence/:fileId — owner or admin only, safe path confinement
router.get('/:id/evidence/:fileId', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const db = getDb();
    const report = db
      .prepare('SELECT id, user_id FROM reports WHERE id = ? OR report_id = ?')
      .get(req.params.id, req.params.id) as { id: string; user_id: string } | undefined;

    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    if (report.user_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to access this evidence file.' });
      return;
    }

    const fileRecord = db
      .prepare('SELECT * FROM evidence_files WHERE id = ? AND report_id = ?')
      .get(req.params.fileId, report.id) as EvidenceRow | undefined;

    if (!fileRecord) {
      res.status(404).json({ error: 'Evidence file not found.' });
      return;
    }

    const filePath = resolveSafeEvidencePath(fileRecord.stored_name);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Evidence file is missing from storage.' });
      return;
    }

    res.setHeader('Content-Type', fileRecord.mime_type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${fileRecord.mime_type === 'application/pdf' ? 'attachment' : 'inline'}; filename="${fileRecord.original_name}"`
    );
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error('Serve evidence error:', err);
    res.status(500).json({ error: 'Unable to retrieve evidence file.' });
  }
});

// PUT /api/reports/:id — owner may update their own pending report (never status/admin notes)
router.put('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM reports WHERE id = ?')
      .get(req.params.id) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    if (existing.user_id !== req.user!.id) {
      res.status(403).json({ error: 'You can only edit your own submitted reports.' });
      return;
    }
    if (existing.status !== 'pending') {
      res.status(400).json({ error: 'Only pending reports can be edited.' });
      return;
    }

    const jobRole = cleanText(req.body?.jobRole, 160) || String(existing.job_role);
    const scamDescription =
      cleanText(req.body?.scamDescription, 3000) || String(existing.scam_description);
    const recruiterName =
      typeof req.body?.recruiterName === 'string'
        ? cleanText(req.body.recruiterName, 120)
        : String(existing.recruiter_name);
    const recruiterContact =
      typeof req.body?.recruiterContact === 'string'
        ? cleanText(req.body.recruiterContact, 180)
        : String(existing.recruiter_contact);

    if (scamDescription.length < 20) {
      res.status(400).json({ error: 'Description must be at least 20 characters.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE reports
      SET job_role = ?, recruiter_name = ?, recruiter_contact = ?, scam_description = ?, updated_at = ?
      WHERE id = ?
    `).run(jobRole, recruiterName, recruiterContact, scamDescription, now, String(existing.id));

    const updated = db.prepare('SELECT * FROM reports WHERE id = ?').get(String(existing.id)) as Record<string, unknown>;
    res.json({
      message: 'Report updated successfully.',
      report: {
        ...updated,
        payment_requested: Boolean(updated.payment_requested),
        evidence_files: getEvidenceList(String(existing.id)),
      },
    });
  } catch (err) {
    console.error('Update report error:', err);
    res.status(500).json({ error: 'Unable to update report.' });
  }
});

// DELETE /api/reports/:id — owner can delete their own pending report
router.delete('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const db = getDb();
    const existing = db
      .prepare('SELECT id, user_id, status FROM reports WHERE id = ?')
      .get(req.params.id) as { id: string; user_id: string; status: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    if (existing.user_id !== req.user!.id) {
      res.status(403).json({ error: 'You can only delete your own pending reports.' });
      return;
    }
    if (existing.status !== 'pending') {
      res.status(400).json({ error: 'Reports that are under review or resolved cannot be deleted.' });
      return;
    }

    const files = db
      .prepare('SELECT stored_name FROM evidence_files WHERE report_id = ?')
      .all(existing.id) as unknown as Array<{ stored_name: string }>;

    db.prepare('DELETE FROM reports WHERE id = ?').run(existing.id);
    for (const f of files) {
      removeEvidenceFile(f.stored_name);
    }

    res.json({ message: 'Pending report deleted.' });
  } catch (err) {
    console.error('Delete report error:', err);
    res.status(500).json({ error: 'Unable to delete report.' });
  }
});

export default router;
