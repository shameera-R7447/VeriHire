import express from 'express';
import { getDb } from '../config/database.ts';
import { getGeminiClient } from '../config/gemini.ts';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { webLookupRateLimiter } from '../middleware/rateLimit.ts';
import { generateId } from '../utils/reportId.ts';
import {
  ALLOWED_COMPANY_STATUSES,
  cleanText,
  sanitizeHttpUrl,
} from '../utils/validation.ts';

const router = express.Router();

interface CompanyRow {
  id: string;
  company_name: string;
  aliases?: string;
  website: string;
  location: string;
  industry: string;
  verification_status: 'verified' | 'under_review' | 'reported';
  verification_notes: string;
  verification_date: string | null;
  is_sample: number;
  created_at: string;
  updated_at: string;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractAliasTokens(aliases?: string): string[] {
  if (!aliases) return [];
  return aliases
    .split(',')
    .map((part) => normalizeText(part))
    .filter(Boolean);
}

function buildAcronym(name: string): string {
  const words = normalizeText(name)
    .split(' ')
    .filter((w) => w.length > 0 && !['limited', 'ltd', 'pvt', 'private', 'inc', 'llc', 'corp', 'plc', 'the', 'and', 'of'].includes(w));
  return words.map((w) => w[0]).join('');
}

function scoreCompanyMatch(company: CompanyRow, rawQuery: string): number {
  const qNorm = normalizeText(rawQuery);
  if (!qNorm) return 1;

  const qCompact = qNorm.replace(/\s+/g, '');
  const qTokens = qNorm.split(' ').filter(Boolean);

  const nameNorm = normalizeText(company.company_name);
  const nameCompact = nameNorm.replace(/\s+/g, '');
  const aliasList = extractAliasTokens(company.aliases);
  const acronym = buildAcronym(company.company_name);
  const industryNorm = normalizeText(company.industry || '');
  const locationNorm = normalizeText(company.location || '');
  const websiteNorm = normalizeText((company.website || '').replace(/^https?:\/\//i, '').replace(/^www\./i, ''));

  // Exact full name match
  if (nameNorm === qNorm || nameCompact === qCompact) return 100;
  // Exact abbreviation / alias match (e.g., TCS, INFY, WIT, ACN)
  if (aliasList.some((a) => a === qNorm || a.replace(/\s+/g, '') === qCompact)) return 95;
  // Exact generated acronym match (e.g., BFC -> Bright Future Consultancy)
  if (acronym && acronym === qCompact) return 90;
  // Name starts with query
  if (nameNorm.startsWith(qNorm) || nameCompact.startsWith(qCompact)) return 82;
  // Alias starts with query
  if (aliasList.some((a) => a.startsWith(qNorm) || a.replace(/\s+/g, '').startsWith(qCompact))) return 78;
  // Substring match inside name or aliases
  if (nameNorm.includes(qNorm) || nameCompact.includes(qCompact)) return 70;
  if (aliasList.some((a) => a.includes(qNorm) || a.replace(/\s+/g, '').includes(qCompact))) return 65;
  // All words in multi-word query match combined company fields
  const combined = `${nameNorm} ${aliasList.join(' ')} ${industryNorm} ${locationNorm} ${websiteNorm}`;
  if (qTokens.length > 1 && qTokens.every((t) => combined.includes(t))) return 55;
  // Domain match (e.g. tcs.com)
  if (websiteNorm && websiteNorm.includes(qNorm)) return 50;
  // Industry or location partial match (avoid 1-char noise)
  if (qCompact.length >= 3 && (industryNorm.includes(qNorm) || locationNorm.includes(qNorm))) return 35;

  return 0;
}

function enrichCompany(company: CompanyRow) {
  const db = getDb();
  const stats = db
    .prepare(`
      SELECT
        COUNT(*) as total_complaints,
        SUM(CASE WHEN payment_requested = 1 THEN 1 ELSE 0 END) as payment_complaints,
        SUM(CASE WHEN status IN ('verified', 'rejected') THEN 1 ELSE 0 END) as reviewed_reports,
        SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) as verified_reports
      FROM reports
      WHERE company_id = ? OR LOWER(TRIM(company_name)) = LOWER(TRIM(?))
    `)
    .get(company.id, company.company_name) as {
    total_complaints: number;
    payment_complaints: number | null;
    reviewed_reports: number | null;
    verified_reports: number | null;
  };

  return {
    ...company,
    is_sample: Boolean(company.is_sample),
    total_complaints: stats.total_complaints || 0,
    payment_complaints: stats.payment_complaints || 0,
    reviewed_reports: stats.reviewed_reports || 0,
    verified_reports: stats.verified_reports || 0,
  };
}

// GET /api/companies
router.get('/', (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM companies ORDER BY updated_at DESC')
      .all() as unknown as CompanyRow[];

    res.json({ companies: rows.map(enrichCompany) });
  } catch (err) {
    console.error('List companies error:', err);
    res.status(500).json({ error: 'Unable to load company records.' });
  }
});

// GET /api/companies/search?name=
router.get('/search', (req, res) => {
  try {
    const rawName = cleanText(req.query.name, 120);
    const db = getDb();

    if (!rawName) {
      const rows = db
        .prepare(`
          SELECT * FROM companies
          ORDER BY
            CASE verification_status
              WHEN 'verified' THEN 0
              WHEN 'under_review' THEN 1
              ELSE 2
            END,
            updated_at DESC
          LIMIT 50
        `)
        .all() as unknown as CompanyRow[];
      res.json({ query: '', companies: rows.map(enrichCompany), unmatchedReportStats: null });
      return;
    }

    // Fetch all company rows and perform smart case-insensitive / partial / abbreviation / alias ranking.
    const allRows = db
      .prepare('SELECT * FROM companies ORDER BY updated_at DESC')
      .all() as unknown as CompanyRow[];

    const scored = allRows
      .map((row) => ({ row, score: scoreCompanyMatch(row, rawName) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.row.updated_at.localeCompare(a.row.updated_at);
      });

    const matchedRows = scored.map((item) => item.row);

    // Also count complaints mentioning this name even if no company record exists yet.
    const pattern = `%${rawName}%`;
    const unmatched = db
      .prepare(`
        SELECT
          COUNT(*) as total_complaints,
          SUM(CASE WHEN payment_requested = 1 THEN 1 ELSE 0 END) as payment_complaints,
          SUM(CASE WHEN status IN ('verified', 'rejected') THEN 1 ELSE 0 END) as reviewed_reports
        FROM reports
        WHERE company_id IS NULL AND LOWER(company_name) LIKE LOWER(?)
      `)
      .get(pattern) as {
      total_complaints: number;
      payment_complaints: number | null;
      reviewed_reports: number | null;
    };

    res.json({
      query: rawName,
      companies: matchedRows.map(enrichCompany),
      unmatchedReportStats:
        matchedRows.length === 0 && unmatched.total_complaints > 0
          ? {
              total_complaints: unmatched.total_complaints,
              payment_complaints: unmatched.payment_complaints || 0,
              reviewed_reports: unmatched.reviewed_reports || 0,
            }
          : null,
    });
  } catch (err) {
    console.error('Search companies error:', err);
    res.status(500).json({ error: 'Unable to search companies right now.' });
  }
});

// GET /api/companies/web-lookup?name= — Live Google Search grounded verification info (external, never mutates DB status)
router.get('/web-lookup', webLookupRateLimiter, async (req, res) => {
  try {
    const rawName = cleanText(req.query.name, 120);
    if (!rawName || rawName.length < 2) {
      res.status(400).json({ error: 'Please enter at least 2 characters to run a web verification search.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Google web verification is currently unavailable because the server API key is not configured.',
      });
      return;
    }

    const schema = {
      type: 'object',
      properties: {
        officialName: { type: 'string', description: 'Official registered or commonly known name of the company.' },
        websiteFound: { type: 'boolean', description: 'True if a verifiable official company website was found via search.' },
        officialWebsite: { type: 'string', description: 'Official corporate homepage URL starting with https://, or empty string if not found.' },
        careersUrl: { type: 'string', description: 'Official careers or jobs portal URL starting with https://, or empty string if not found.' },
        industry: { type: 'string', description: 'Primary industry or business sector.' },
        headquarters: { type: 'string', description: 'Headquarters city and country, or empty string if unknown.' },
        founded: { type: 'string', description: 'Founding year if confirmed, or empty string if unknown.' },
        overview: { type: 'string', description: 'Concise 2-3 sentence factual summary of what the company does.' },
        webPresenceAssessment: {
          type: 'string',
          enum: ['established', 'limited', 'warning_signals', 'not_found'],
          description: 'established for well-documented legitimate businesses, limited for minimal/unverified web presence, warning_signals if search reveals public recruitment scam/fraud warnings, not_found if no reliable record exists.',
        },
        recruitmentSafetyNotes: {
          type: 'string',
          description: 'Concise factual notes on official email domain patterns, public scam/impersonation warnings if found, or verification advice. Never invent complaints.',
        },
        verificationChecklist: {
          type: 'array',
          items: { type: 'string' },
          description: '3 to 4 short practical steps a job seeker should check before trusting an offer from this company.',
        },
      },
      required: [
        'officialName',
        'websiteFound',
        'officialWebsite',
        'careersUrl',
        'industry',
        'headquarters',
        'founded',
        'overview',
        'webPresenceAssessment',
        'recruitmentSafetyNotes',
        'verificationChecklist',
      ],
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a factual corporate research assistant for VeriHire, a recruitment safety platform. ' +
        'Use Google Search to verify the requested company’s official website, official careers page, industry, headquarters, founding year, and any public job-scam or recruiter-impersonation warnings. ' +
        'Only include URLs that actually appear in search results; leave URLs as empty strings if unconfirmed. ' +
        'Never invent scam accusations or guarantee safety—always remind candidates that scammers can impersonate real brands.',
      input: `Look up this company for job-seeker verification: "${rawName}". Return accurate JSON matching the schema.`,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
      store: false,
    });

    const rawOutput = (interaction.output_text || '').trim();
    if (!rawOutput) {
      res.status(502).json({ error: 'Web verification returned an empty response. Please try again.' });
      return;
    }

    const cleanedJson = rawOutput
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
    } catch {
      res.status(502).json({ error: 'Unable to parse web verification results. Please try again.' });
      return;
    }

    const officialSiteCheck = sanitizeHttpUrl(typeof parsed.officialWebsite === 'string' ? parsed.officialWebsite : '');
    const careersCheck = sanitizeHttpUrl(typeof parsed.careersUrl === 'string' ? parsed.careersUrl : '');

    // Extract deduplicated grounded web citation URLs from model_output annotations.
    const sourcesMap = new Map<string, { url: string; title: string }>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                const safe = sanitizeHttpUrl(ann.url);
                if (safe.valid && safe.url && !sourcesMap.has(safe.url)) {
                  let fallbackTitle = safe.url;
                  try {
                    fallbackTitle = new URL(safe.url).hostname.replace(/^www\./i, '');
                  } catch {
                    // Use URL as label.
                  }
                  sourcesMap.set(safe.url, {
                    url: safe.url,
                    title: cleanText(ann.title, 120) || fallbackTitle,
                  });
                }
              }
            }
          }
        }
      }
    }

    const allowedAssessments = new Set(['established', 'limited', 'warning_signals', 'not_found']);
    const rawAssessment = typeof parsed.webPresenceAssessment === 'string' ? parsed.webPresenceAssessment : 'limited';
    const webPresenceAssessment = allowedAssessments.has(rawAssessment) ? rawAssessment : 'limited';

    const rawChecklist = Array.isArray(parsed.verificationChecklist) ? parsed.verificationChecklist : [];
    const verificationChecklist = rawChecklist
      .map((item) => cleanText(item, 180))
      .filter(Boolean)
      .slice(0, 5);

    res.json({
      query: rawName,
      lookup: {
        officialName: cleanText(parsed.officialName, 160) || rawName,
        websiteFound: Boolean(parsed.websiteFound && officialSiteCheck.valid && officialSiteCheck.url),
        officialWebsite: officialSiteCheck.valid ? officialSiteCheck.url : '',
        careersUrl: careersCheck.valid ? careersCheck.url : '',
        industry: cleanText(parsed.industry, 120),
        headquarters: cleanText(parsed.headquarters, 160),
        founded: cleanText(parsed.founded, 40),
        overview: cleanText(parsed.overview, 800),
        webPresenceAssessment,
        recruitmentSafetyNotes: cleanText(parsed.recruitmentSafetyNotes, 800),
        verificationChecklist,
        sources: Array.from(sourcesMap.values()).slice(0, 8),
        checkedAt: new Date().toISOString(),
      },
    });
  } catch (err: unknown) {
    console.error('Company web lookup error:', err);
    const message = err instanceof Error ? err.message : '';
    const status = (err as { status?: number } | null)?.status;

    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message)) {
      res.status(429).json({
        error:
          'Live Google web lookup reached its API quota limit. Upgrading to a billing-enabled API key in Settings > Secrets increases your quota.',
      });
      return;
    }
    if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(message)) {
      res.status(502).json({
        error: 'Web verification could not authenticate with the search service. Please check server configuration.',
      });
      return;
    }

    res.status(502).json({
      error: 'Unable to fetch live Google web verification details right now. Please try again.',
    });
  }
});

// GET /api/companies/:id
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const company = db
      .prepare('SELECT * FROM companies WHERE id = ?')
      .get(req.params.id) as CompanyRow | undefined;

    if (!company) {
      res.status(404).json({ error: 'Company record not found.' });
      return;
    }

    // Public-safe report summaries (excludes reporter PII and private evidence).
    const publicReports = db
      .prepare(`
        SELECT
          report_id,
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
        WHERE (company_id = ? OR LOWER(TRIM(company_name)) = LOWER(TRIM(?)))
          AND status IN ('under_review', 'verified', 'rejected')
        ORDER BY updated_at DESC
      `)
      .all(company.id, company.company_name) as Array<Record<string, unknown>>;

    res.json({
      company: enrichCompany(company),
      reports: publicReports.map((r) => ({
        ...r,
        payment_requested: Boolean(r.payment_requested),
        is_sample: Boolean(r.is_sample),
      })),
    });
  } catch (err) {
    console.error('Get company error:', err);
    res.status(500).json({ error: 'Unable to load company details.' });
  }
});

// POST /api/companies (admin only)
router.post('/', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const companyName = cleanText(req.body?.companyName, 160);
    const rawWebsite = cleanText(req.body?.website, 300);
    const location = cleanText(req.body?.location, 160);
    const industry = cleanText(req.body?.industry, 120);
    const verificationStatus = cleanText(req.body?.verificationStatus, 30) || 'under_review';
    const verificationNotes = cleanText(req.body?.verificationNotes, 1500);

    if (!companyName || companyName.length < 2) {
      res.status(400).json({ error: 'Company name is required.' });
      return;
    }

    const websiteCheck = sanitizeHttpUrl(rawWebsite);
    if (!websiteCheck.valid) {
      res.status(400).json({ error: 'Website must start with http:// or https://.' });
      return;
    }

    if (!ALLOWED_COMPANY_STATUSES.includes(verificationStatus as (typeof ALLOWED_COMPANY_STATUSES)[number])) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }

    if (verificationStatus === 'verified' && verificationNotes.length < 15) {
      res.status(400).json({
        error: 'Before marking a company as verified, describe what information was checked (at least 15 characters).',
      });
      return;
    }

    const db = getDb();
    const id = generateId('comp');
    const now = new Date().toISOString();
    const verificationDate = verificationStatus === 'verified' ? now.slice(0, 10) : null;

    db.prepare(`
      INSERT INTO companies (
        id, company_name, website, location, industry,
        verification_status, verification_notes, verification_date,
        is_sample, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
    `).run(
      id,
      companyName,
      websiteCheck.url,
      location,
      industry,
      verificationStatus,
      verificationNotes,
      verificationDate,
      now,
      now
    );

    db.prepare(`
      INSERT INTO admin_audit_logs (
        id, admin_id, target_type, target_id, target_label,
        action, previous_status, new_status, review_notes, created_at
      ) VALUES (?, ?, 'company', ?, ?, 'company_created', '', ?, ?, ?)
    `).run(
      generateId('aud'),
      req.user!.id,
      id,
      companyName,
      verificationStatus,
      verificationNotes || 'Initial company record added by administrator.',
      now
    );

    const created = db.prepare('SELECT * FROM companies WHERE id = ?').get(id) as unknown as CompanyRow;
    res.status(201).json({
      message: 'Company record created.',
      company: enrichCompany(created),
    });
  } catch (err) {
    console.error('Create company error:', err);
    res.status(500).json({ error: 'Unable to create company record.' });
  }
});

// PUT /api/companies/:id (admin only)
router.put('/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM companies WHERE id = ?')
      .get(req.params.id) as CompanyRow | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Company record not found.' });
      return;
    }

    const companyName = cleanText(req.body?.companyName, 160) || existing.company_name;
    const rawWebsite =
      typeof req.body?.website === 'string' ? cleanText(req.body.website, 300) : existing.website;
    const location =
      typeof req.body?.location === 'string' ? cleanText(req.body.location, 160) : existing.location;
    const industry =
      typeof req.body?.industry === 'string' ? cleanText(req.body.industry, 120) : existing.industry;

    const websiteCheck = sanitizeHttpUrl(rawWebsite);
    if (!websiteCheck.valid) {
      res.status(400).json({ error: 'Website must start with http:// or https://.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE companies
      SET company_name = ?, website = ?, location = ?, industry = ?, updated_at = ?
      WHERE id = ?
    `).run(companyName, websiteCheck.url, location, industry, now, existing.id);

    db.prepare(`
      INSERT INTO admin_audit_logs (
        id, admin_id, target_type, target_id, target_label,
        action, previous_status, new_status, review_notes, created_at
      ) VALUES (?, ?, 'company', ?, ?, 'company_updated', ?, ?, ?, ?)
    `).run(
      generateId('aud'),
      req.user!.id,
      existing.id,
      companyName,
      existing.verification_status,
      existing.verification_status,
      'Updated company profile details.',
      now
    );

    const updated = db.prepare('SELECT * FROM companies WHERE id = ?').get(existing.id) as unknown as CompanyRow;
    res.json({
      message: 'Company details updated.',
      company: enrichCompany(updated),
    });
  } catch (err) {
    console.error('Update company error:', err);
    res.status(500).json({ error: 'Unable to update company record.' });
  }
});

export default router;
