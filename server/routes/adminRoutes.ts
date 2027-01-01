import express from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../config/database.ts';
import { env } from '../config/env.ts';
import {
  requireAdmin,
  requireAuth,
  signToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { authRateLimiter } from '../middleware/rateLimit.ts';
import { generateId } from '../utils/reportId.ts';
import {
  ALLOWED_COMPANY_STATUSES,
  ALLOWED_REPORT_STATUSES,
  cleanText,
  isStrongPassword,
  isValidEmail,
} from '../utils/validation.ts';

const router = express.Router();

// Public status check so the Admin Login page knows whether first-run setup is needed.
router.get('/status', (_req, res) => {
  const db = getDb();
  const envManaged = Boolean(env.adminPassword && env.adminEmail);
  const existingAdmin = db
    .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'")
    .get() as { count: number };

  res.json({
    adminConfigured: envManaged || existingAdmin.count > 0,
    envManaged,
  });
});

// One-time first-run admin account setup when no admin exists and env credentials are unset.
router.post('/setup', authRateLimiter, async (req, res) => {
  try {
    if (env.adminPassword && env.adminEmail) {
      res.status(409).json({
        error: 'Admin credentials are managed via environment variables.',
      });
      return;
    }

    const db = getDb();
    const existingAdmin = db
      .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'")
      .get() as { count: number };

    if (existingAdmin.count > 0) {
      res.status(409).json({
        error: 'An administrator account has already been configured. Please sign in instead.',
      });
      return;
    }

    const name = cleanText(req.body?.name, 100) || 'Platform Administrator';
    const email = cleanText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid administrator email address.' });
      return;
    }
    if (!isStrongPassword(password)) {
      res.status(400).json({
        error: 'Password must be at least 8 characters with both letters and numbers.',
      });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password and confirmation do not match.' });
      return;
    }

    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingEmail) {
      res.status(409).json({ error: 'That email is already registered as a regular account. Use a distinct admin email.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = generateId('adm');
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, name, email, mobile, password_hash, role, created_at)
      VALUES (?, ?, ?, '0000000000', ?, 'admin', ?)
    `).run(id, name, email, passwordHash, createdAt);

    const user = {
      id,
      name,
      email,
      mobile: '0000000000',
      role: 'admin' as const,
      created_at: createdAt,
    };
    const token = signToken(user);

    res.status(201).json({
      message: 'Administrator account claimed and locked successfully.',
      token,
      user,
    });
  } catch (err) {
    console.error('Admin setup error:', err);
    res.status(500).json({ error: 'Unable to complete administrator setup.' });
  }
});

// Dedicated admin login supporting env-configured admin override or DB-hashed admin account.
router.post('/login', authRateLimiter, async (req, res) => {
  try {
    const email = cleanText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter a valid admin email and password.' });
      return;
    }

    const db = getDb();

    // Environment-configured admin overrides fallback hash when provided.
    if (env.adminEmail && env.adminPassword) {
      if (email !== env.adminEmail || password !== env.adminPassword) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }

      let adminRow = db
        .prepare("SELECT id, name, email, mobile, role, created_at FROM users WHERE email = ? AND role = 'admin'")
        .get(email) as
        | { id: string; name: string; email: string; mobile: string; role: 'admin'; created_at: string }
        | undefined;

      if (!adminRow) {
        const id = generateId('adm');
        const createdAt = new Date().toISOString();
        const passwordHash = await bcrypt.hash(password, 10);
        db.prepare(`
          INSERT INTO users (id, name, email, mobile, password_hash, role, created_at)
          VALUES (?, 'Platform Administrator', ?, '0000000000', ?, 'admin', ?)
        `).run(id, email, passwordHash, createdAt);
        adminRow = {
          id,
          name: 'Platform Administrator',
          email,
          mobile: '0000000000',
          role: 'admin',
          created_at: createdAt,
        };
      }

      const token = signToken(adminRow);
      res.json({ message: 'Admin signed in.', token, user: adminRow });
      return;
    }

    const row = db
      .prepare("SELECT id, name, email, mobile, password_hash, role, created_at FROM users WHERE email = ? AND role = 'admin'")
      .get(email) as
      | {
          id: string;
          name: string;
          email: string;
          mobile: string;
          password_hash: string;
          role: 'admin';
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      mobile: row.mobile,
      role: row.role,
      created_at: row.created_at,
    };
    const token = signToken(user);
    res.json({ message: 'Admin signed in.', token, user });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Unable to authenticate administrator.' });
  }
});

// All routes below require authenticated admin role.
router.use(requireAuth, requireAdmin);

// GET /api/admin/dashboard
router.get('/dashboard', (_req, res) => {
  try {
    const db = getDb();
    const userCount = db
      .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'user' AND email != 'sample-archive@verihire.invalid'")
      .get() as { count: number };
    const companyCount = db
      .prepare('SELECT COUNT(*) as count FROM companies')
      .get() as { count: number };
    const reportStats = db
      .prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'under_review' THEN 1 ELSE 0 END) as under_review,
          SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) as verified,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected
        FROM reports
      `)
      .get() as {
      total: number;
      pending: number | null;
      under_review: number | null;
      verified: number | null;
      rejected: number | null;
    };

    const recentAuditLogs = db
      .prepare(`
        SELECT a.*, u.name as admin_name
        FROM admin_audit_logs a
        LEFT JOIN users u ON u.id = a.admin_id
        ORDER BY a.created_at DESC
        LIMIT 12
      `)
      .all();

    res.json({
      stats: {
        totalUsers: userCount.count,
        totalCompanies: companyCount.count,
        totalReports: reportStats.total,
        pendingReports: reportStats.pending || 0,
        underReviewReports: reportStats.under_review || 0,
        verifiedReports: reportStats.verified || 0,
        rejectedReports: reportStats.rejected || 0,
      },
      recentAuditLogs,
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ error: 'Unable to load dashboard statistics.' });
  }
});

// GET /api/admin/users
router.get('/users', (_req, res) => {
  try {
    const db = getDb();
    const users = db
      .prepare(`
        SELECT
          u.id, u.name, u.email, u.mobile, u.role, u.created_at,
          (SELECT COUNT(*) FROM reports r WHERE r.user_id = u.id) as report_count
        FROM users u
        WHERE u.email != 'sample-archive@verihire.invalid'
        ORDER BY u.created_at DESC
      `)
      .all();

    res.json({ users });
  } catch (err) {
    console.error('Admin users error:', err);
    res.status(500).json({ error: 'Unable to load users.' });
  }
});

// GET /api/admin/reports
router.get('/reports', (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT r.*, u.name as user_name, u.email as user_email
        FROM reports r
        LEFT JOIN users u ON u.id = r.user_id
        ORDER BY
          CASE r.status
            WHEN 'pending' THEN 0
            WHEN 'under_review' THEN 1
            WHEN 'verified' THEN 2
            ELSE 3
          END,
          r.created_at DESC
      `)
      .all() as Array<Record<string, unknown>>;

    const evidenceStmt = db.prepare(
      'SELECT id, report_id, original_name, mime_type, size_bytes, created_at FROM evidence_files WHERE report_id = ?'
    );

    res.json({
      reports: rows.map((r) => ({
        ...r,
        payment_requested: Boolean(r.payment_requested),
        is_sample: Boolean(r.is_sample),
        evidence_files: evidenceStmt.all(String(r.id)),
      })),
    });
  } catch (err) {
    console.error('Admin reports error:', err);
    res.status(500).json({ error: 'Unable to load submitted reports.' });
  }
});

// PUT /api/admin/reports/:id/status
router.put('/reports/:id/status', (req: AuthenticatedRequest, res) => {
  try {
    const status = cleanText(req.body?.status, 30);
    const adminNotes = cleanText(req.body?.adminNotes, 1500);

    if (!ALLOWED_REPORT_STATUSES.includes(status as (typeof ALLOWED_REPORT_STATUSES)[number])) {
      res.status(400).json({ error: 'Invalid report status value.' });
      return;
    }

    if ((status === 'verified' || status === 'rejected') && adminNotes.length < 10) {
      res.status(400).json({
        error: 'Please provide an explanation (at least 10 characters) when approving or rejecting a report.',
      });
      return;
    }

    const db = getDb();
    const existing = db
      .prepare('SELECT id, report_id, company_name, status FROM reports WHERE id = ? OR report_id = ?')
      .get(req.params.id, req.params.id) as
      | { id: string; report_id: string; company_name: string; status: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE reports
      SET status = ?, admin_notes = ?, updated_at = ?
      WHERE id = ?
    `).run(status, adminNotes, now, existing.id);

    db.prepare(`
      INSERT INTO admin_audit_logs (
        id, admin_id, target_type, target_id, target_label,
        action, previous_status, new_status, review_notes, created_at
      ) VALUES (?, ?, 'report', ?, ?, 'status_change', ?, ?, ?, ?)
    `).run(
      generateId('aud'),
      req.user!.id,
      existing.id,
      `${existing.report_id} · ${existing.company_name}`,
      existing.status,
      status,
      adminNotes,
      now
    );

    const updated = db
      .prepare(`
        SELECT r.*, u.name as user_name, u.email as user_email
        FROM reports r
        LEFT JOIN users u ON u.id = r.user_id
        WHERE r.id = ?
      `)
      .get(existing.id) as Record<string, unknown>;

    res.json({
      message: `Report status updated to ${status.replace('_', ' ')}.`,
      report: {
        ...updated,
        payment_requested: Boolean(updated.payment_requested),
        is_sample: Boolean(updated.is_sample),
      },
    });
  } catch (err) {
    console.error('Update report status error:', err);
    res.status(500).json({ error: 'Unable to update report status.' });
  }
});

// PUT /api/admin/companies/:id/verification
router.put('/companies/:id/verification', (req: AuthenticatedRequest, res) => {
  try {
    const verificationStatus = cleanText(req.body?.verificationStatus, 30);
    const verificationNotes = cleanText(req.body?.verificationNotes, 1500);

    if (!ALLOWED_COMPANY_STATUSES.includes(verificationStatus as (typeof ALLOWED_COMPANY_STATUSES)[number])) {
      res.status(400).json({ error: 'Invalid company verification status.' });
      return;
    }

    if (verificationStatus === 'verified' && verificationNotes.length < 15) {
      res.status(400).json({
        error: 'Before marking a company as verified, explain what information was reviewed (at least 15 characters).',
      });
      return;
    }

    const db = getDb();
    const existing = db
      .prepare('SELECT id, company_name, verification_status FROM companies WHERE id = ?')
      .get(req.params.id) as
      | { id: string; company_name: string; verification_status: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Company record not found.' });
      return;
    }

    const now = new Date().toISOString();
    const verificationDate = verificationStatus === 'verified' ? now.slice(0, 10) : now.slice(0, 10);

    db.prepare(`
      UPDATE companies
      SET verification_status = ?, verification_notes = ?, verification_date = ?, updated_at = ?
      WHERE id = ?
    `).run(verificationStatus, verificationNotes, verificationDate, now, existing.id);

    db.prepare(`
      INSERT INTO admin_audit_logs (
        id, admin_id, target_type, target_id, target_label,
        action, previous_status, new_status, review_notes, created_at
      ) VALUES (?, ?, 'company', ?, ?, 'verification_update', ?, ?, ?, ?)
    `).run(
      generateId('aud'),
      req.user!.id,
      existing.id,
      existing.company_name,
      existing.verification_status,
      verificationStatus,
      verificationNotes,
      now
    );

    const updated = db.prepare('SELECT * FROM companies WHERE id = ?').get(existing.id);
    res.json({
      message: `Company status updated to ${verificationStatus.replace('_', ' ')}.`,
      company: updated,
    });
  } catch (err) {
    console.error('Update company verification error:', err);
    res.status(500).json({ error: 'Unable to update company verification.' });
  }
});

// GET /api/admin/audit-logs
router.get('/audit-logs', (_req, res) => {
  try {
    const db = getDb();
    const logs = db
      .prepare(`
        SELECT a.*, u.name as admin_name
        FROM admin_audit_logs a
        LEFT JOIN users u ON u.id = a.admin_id
        ORDER BY a.created_at DESC
        LIMIT 100
      `)
      .all();

    res.json({ logs });
  } catch (err) {
    console.error('Admin audit logs error:', err);
    res.status(500).json({ error: 'Unable to load audit logs.' });
  }
});

export default router;
