import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { ensureRuntimeDirectories, env } from './env.ts';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  ensureRuntimeDirectories();
  const db = new DatabaseSync(env.dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      mobile TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      company_name TEXT NOT NULL,
      website TEXT DEFAULT '',
      location TEXT DEFAULT '',
      industry TEXT DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'under_review' CHECK(verification_status IN ('verified', 'under_review', 'reported')),
      verification_notes TEXT DEFAULT '',
      verification_date TEXT,
      is_sample INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      company_id TEXT,
      company_name TEXT NOT NULL,
      job_role TEXT NOT NULL,
      offer_source TEXT NOT NULL,
      recruiter_name TEXT DEFAULT '',
      recruiter_contact TEXT DEFAULT '',
      job_offer_url TEXT DEFAULT '',
      payment_requested INTEGER NOT NULL DEFAULT 0,
      payment_amount REAL DEFAULT 0,
      payment_purpose TEXT DEFAULT '',
      scam_description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'under_review', 'verified', 'rejected')),
      admin_notes TEXT DEFAULT '',
      is_sample INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS evidence_files (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT,
      target_type TEXT NOT NULL CHECK(target_type IN ('report', 'company')),
      target_id TEXT NOT NULL,
      target_label TEXT NOT NULL,
      action TEXT NOT NULL,
      previous_status TEXT DEFAULT '',
      new_status TEXT DEFAULT '',
      review_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(company_name);
    CREATE INDEX IF NOT EXISTS idx_reports_user ON reports(user_id);
    CREATE INDEX IF NOT EXISTS idx_reports_company ON reports(company_id);
    CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
  `);

  ensureAliasesColumn(db);
  seedSampleDataIfEmpty(db);
  ensurePredefinedVerifiedCompanies(db);
  dbInstance = db;
  return db;
}

function ensureAliasesColumn(db: DatabaseSync): void {
  const columns = db
    .prepare('PRAGMA table_info(companies)')
    .all() as unknown as Array<{ name: string }>;
  const existingNames = new Set(columns.map((c) => c.name));

  const requiredCols: Array<[string, string]> = [
    ['aliases', "TEXT DEFAULT ''"],
    ['careers_url', "TEXT DEFAULT ''"],
    ['founded_year', "TEXT DEFAULT ''"],
    ['official_email_domain', "TEXT DEFAULT ''"],
    ['fraud_advisory', "TEXT DEFAULT ''"],
  ];

  for (const [colName, colDef] of requiredCols) {
    if (!existingNames.has(colName)) {
      db.exec(`ALTER TABLE companies ADD COLUMN ${colName} ${colDef};`);
    }
  }
}

function ensurePredefinedVerifiedCompanies(db: DatabaseSync): void {
  const predefined = [
    {
      id: 'comp-tcs-verified',
      company_name: 'Tata Consultancy Services (TCS)',
      aliases: 'TCS, Tata Consultancy, Tata, Tata Consultancy Services Limited, TCSL',
      website: 'https://www.tcs.com',
      careers_url: 'https://nextstep.tcs.com',
      location: 'Mumbai, India',
      industry: 'IT Services & Consulting',
      founded_year: '1968',
      official_email_domain: '@tcs.com',
      fraud_advisory:
        'TCS never charges fees or security deposits at any hiring stage and never conducts interviews or issues offers over WhatsApp, Telegram, or SMS. Verify inquiries via careers@tcs.com or 1800-209-3111.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Corporate website (tcs.com), NextStep careers portal, and recruitment fraud advisory verified. A Verified company identity does not guarantee that every recruiter claiming to represent this company is genuine—always confirm @tcs.com emails.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:00:00.000Z',
      updated_at: '2026-12-20T09:00:00.000Z',
    },
    {
      id: 'comp-infosys-verified',
      company_name: 'Infosys',
      aliases: 'INFY, Infosys Limited, Infosys Ltd',
      website: 'https://www.infosys.com',
      careers_url: 'https://career.infosys.com',
      location: 'Bengaluru, India',
      industry: 'IT Services & Consulting',
      founded_year: '1981',
      official_email_domain: '@infosys.com',
      fraud_advisory:
        'Infosys follows merit-based hiring and never asks for money, training fees, or security deposits. Official communications come only from @infosys.com. Offer letters can be cross-checked at career.infosys.com/offerValidation.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Corporate website (infosys.com), official careers portal, and offer validation advisory verified. A Verified company identity does not guarantee that every outreach using this name is genuine.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:01:00.000Z',
      updated_at: '2026-12-20T09:01:00.000Z',
    },
    {
      id: 'comp-wipro-verified',
      company_name: 'Wipro',
      aliases: 'WIT, Wipro Limited, Wipro Ltd, Wipro Enterprises',
      website: 'https://www.wipro.com',
      careers_url: 'https://careers.wipro.com',
      location: 'Bengaluru, India',
      industry: 'IT Services & Consulting',
      founded_year: '1945',
      official_email_domain: '@wipro.com',
      fraud_advisory:
        'Wipro does not charge any payment, deposit, or equipment fee from applicants. Legitimate hiring emails originate strictly from @wipro.com. Verify suspicious messages via recruitment@wipro.com.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Corporate website (wipro.com), official careers portal, and recruitment fraud advisory verified. Always check @wipro.com domains before sharing documents.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:02:00.000Z',
      updated_at: '2026-12-20T09:02:00.000Z',
    },
    {
      id: 'comp-accenture-verified',
      company_name: 'Accenture',
      aliases: 'ACN, Accenture plc, Accenture India, Accenture Solutions',
      website: 'https://www.accenture.com',
      careers_url: 'https://www.accenture.com/in-en/careers',
      location: 'Dublin, Ireland',
      industry: 'IT Services & Management Consulting',
      founded_year: '1989',
      official_email_domain: '@accenture.com',
      fraud_advisory:
        'Accenture does not authorize any agency or person to collect fees or deposits to secure employment. Official offers are issued through verified Accenture portals. Report suspicious offers to india.fc.check@accenture.com.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Corporate website (accenture.com), careers portal, and fraud check advisory verified. Always validate @accenture.com email addresses independently.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:03:00.000Z',
      updated_at: '2026-12-20T09:03:00.000Z',
    },
    {
      id: 'comp-google-verified',
      company_name: 'Google',
      aliases: 'Alphabet, Alphabet Inc, GOOG, GOOGL, Google LLC',
      website: 'https://www.google.com',
      careers_url: 'https://careers.google.com',
      location: 'Mountain View, California, USA',
      industry: 'Technology & Internet Services',
      founded_year: '1998',
      official_email_domain: '@google.com',
      fraud_advisory:
        'Google recruiters never screen candidates via Telegram or WhatsApp and never ask candidates to buy equipment with their own money or pay training fees. Official emails always come from @google.com.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (google.com), Google Careers portal, and recruiter email policy verified. Watch for look-alike phishing domains claiming to schedule Google interviews.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:04:00.000Z',
      updated_at: '2026-12-20T09:04:00.000Z',
    },
    {
      id: 'comp-microsoft-verified',
      company_name: 'Microsoft',
      aliases: 'MSFT, Microsoft Corporation, Microsoft India',
      website: 'https://www.microsoft.com',
      careers_url: 'https://careers.microsoft.com',
      location: 'Redmond, Washington, USA',
      industry: 'Software & Cloud Computing',
      founded_year: '1975',
      official_email_domain: '@microsoft.com',
      fraud_advisory:
        'Microsoft never charges recruitment fees, security deposits, or equipment charges at any hiring stage. Be wary of unsolicited SMS or messaging-app offers promising high-pay task jobs.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (microsoft.com), Microsoft Careers portal, and hiring fraud guidance verified. Always apply through careers.microsoft.com.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:05:00.000Z',
      updated_at: '2026-12-20T09:05:00.000Z',
    },
    {
      id: 'comp-amazon-verified',
      company_name: 'Amazon',
      aliases: 'AMZN, Amazon.com, Amazon India, AWS, Amazon Web Services',
      website: 'https://www.amazon.com',
      careers_url: 'https://www.amazon.jobs',
      location: 'Seattle, Washington, USA',
      industry: 'E-Commerce & Cloud Technology',
      founded_year: '1994',
      official_email_domain: '@amazon.com',
      fraud_advisory:
        'Amazon explicitly states it never charges fees for background checks, training, documentation, or insurance at any stage. Genuine emails end in @amazon.com and documents are hosted on amazon.jobs or joining.docs.amazon.com.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (amazon.com), Amazon Jobs portal, and anti-fraud advisory verified. Ignore SMS or free-webmail offers for fake rating/assistant tasks.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:06:00.000Z',
      updated_at: '2026-12-20T09:06:00.000Z',
    },
    {
      id: 'comp-ibm-verified',
      company_name: 'IBM',
      aliases: 'International Business Machines, IBM Corporation, IBM India',
      website: 'https://www.ibm.com',
      careers_url: 'https://www.ibm.com/careers',
      location: 'Armonk, New York, USA',
      industry: 'IT Services, Cloud & AI',
      founded_year: '1911',
      official_email_domain: '@ibm.com',
      fraud_advisory:
        'IBM talent acquisition never uses free personal email accounts (Gmail, Yahoo, Outlook) for official hiring. Legitimate emails originate strictly from @ibm.com and never request payments or banking passwords.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (ibm.com), IBM Careers portal, and talent acquisition security advisory verified. Always verify openings on ibm.com/careers.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:07:00.000Z',
      updated_at: '2026-12-20T09:07:00.000Z',
    },
    {
      id: 'comp-cognizant-verified',
      company_name: 'Cognizant',
      aliases: 'CTSH, CTS, Cognizant Technology Solutions',
      website: 'https://www.cognizant.com',
      careers_url: 'https://careers.cognizant.com',
      location: 'Teaneck, New Jersey, USA',
      industry: 'IT Services & Consulting',
      founded_year: '1994',
      official_email_domain: '@cognizant.com',
      fraud_advisory:
        'Cognizant never charges fees, deposits, or processing costs during recruitment and does not authorize third-party agencies to collect hiring fees. Official communications come from corporate @cognizant.com domains.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (cognizant.com), Cognizant Careers portal, and no-fee recruitment policy verified. Always cross-check recruiter domains carefully.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:08:00.000Z',
      updated_at: '2026-12-20T09:08:00.000Z',
    },
    {
      id: 'comp-hcltech-verified',
      company_name: 'HCLTech',
      aliases: 'HCL, HCL Technologies, HCL Tech',
      website: 'https://www.hcltech.com',
      careers_url: 'https://www.hcltech.com/careers',
      location: 'Noida, Uttar Pradesh, India',
      industry: 'IT Services & Engineering',
      founded_year: '1991',
      official_email_domain: '@hcltech.com',
      fraud_advisory:
        'HCLTech never requests money, security deposits, training fees, or equipment charges. Official emails use @hcl.com or @hcltech.com, and interviews are never conducted solely via unverified chat apps.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (hcltech.com), careers portal, and recruitment fraud advisory verified. Confirm official domains before sharing documents.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:09:00.000Z',
      updated_at: '2026-12-20T09:09:00.000Z',
    },
    {
      id: 'comp-capgemini-verified',
      company_name: 'Capgemini',
      aliases: 'CAP, Capgemini SE, Capgemini India',
      website: 'https://www.capgemini.com',
      careers_url: 'https://www.capgemini.com/careers',
      location: 'Paris, France',
      industry: 'IT Services & Consulting',
      founded_year: '1967',
      official_email_domain: '@capgemini.com',
      fraud_advisory:
        'Capgemini warns applicants against social-media job phishing scams. It never demands payments, crypto transfers, or personal financial credentials to process employment applications.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (capgemini.com), careers portal, and anti-phishing recruitment advisory verified. Always verify listings directly at capgemini.com/careers.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:10:00.000Z',
      updated_at: '2026-12-20T09:10:00.000Z',
    },
    {
      id: 'comp-deloitte-verified',
      company_name: 'Deloitte',
      aliases: 'Deloitte Touche Tohmatsu, Deloitte India, Deloitte USI',
      website: 'https://www.deloitte.com',
      careers_url: 'https://www.deloitte.com/careers',
      location: 'London, United Kingdom',
      industry: 'Consulting, Audit & Advisory',
      founded_year: '1845',
      official_email_domain: '@deloitte.com',
      fraud_advisory:
        'Deloitte never asks candidates for registration fees, visa processing fees, or security deposits. Verify or report suspicious India hiring offers at inhiringalert@deloitte.com.',
      verification_status: 'verified',
      verification_notes:
        'Predefined demonstration record (sourced from official web listings): Official website (deloitte.com), global careers portal, and recruitment fraud advisory verified. Stay alert for impersonators on WhatsApp or personal email.',
      verification_date: '2026-12-20',
      created_at: '2026-12-20T09:11:00.000Z',
      updated_at: '2026-12-20T09:11:00.000Z',
    },
  ];

  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO companies (
      id, company_name, aliases, website, careers_url, location, industry,
      founded_year, official_email_domain, fraud_advisory,
      verification_status, verification_notes, verification_date,
      is_sample, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  for (const c of predefined) {
    const existing = db
      .prepare('SELECT id, is_sample FROM companies WHERE id = ? OR LOWER(TRIM(company_name)) = LOWER(TRIM(?)) LIMIT 1')
      .get(c.id, c.company_name) as { id: string; is_sample: number } | undefined;

    if (!existing) {
      insertStmt.run(
        c.id,
        c.company_name,
        c.aliases,
        c.website,
        c.careers_url,
        c.location,
        c.industry,
        c.founded_year,
        c.official_email_domain,
        c.fraud_advisory,
        c.verification_status,
        c.verification_notes,
        c.verification_date,
        c.created_at,
        c.updated_at
      );
    } else if (existing.is_sample === 1) {
      // Backfill enriched verified details on predefined sample rows only (never overwrite admin-managed records).
      db.prepare(`
        UPDATE companies
        SET aliases = CASE WHEN aliases IS NULL OR TRIM(aliases) = '' THEN ? ELSE aliases END,
            careers_url = CASE WHEN careers_url IS NULL OR TRIM(careers_url) = '' THEN ? ELSE careers_url END,
            founded_year = CASE WHEN founded_year IS NULL OR TRIM(founded_year) = '' THEN ? ELSE founded_year END,
            official_email_domain = CASE WHEN official_email_domain IS NULL OR TRIM(official_email_domain) = '' THEN ? ELSE official_email_domain END,
            fraud_advisory = CASE WHEN fraud_advisory IS NULL OR TRIM(fraud_advisory) = '' THEN ? ELSE fraud_advisory END
        WHERE id = ?
      `).run(
        c.aliases,
        c.careers_url,
        c.founded_year,
        c.official_email_domain,
        c.fraud_advisory,
        existing.id
      );
    }
  }
}

function seedSampleDataIfEmpty(db: DatabaseSync): void {
  const existing = db.prepare('SELECT COUNT(*) as count FROM companies').get() as { count: number };
  if (existing.count > 0) {
    return;
  }

  // Create a non-login system placeholder for sample demonstration reports only.
  const sampleReporterId = 'sample-reporter-account';
  const placeholderHash = crypto.randomBytes(32).toString('hex');
  const now = new Date().toISOString();

  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, mobile, password_hash, role, created_at)
    VALUES (?, ?, ?, ?, ?, 'user', ?)
  `).run(sampleReporterId, 'Sample Community Reporter', 'sample-archive@verihire.invalid', '0000000000', placeholderHash, now);

  const companies = [
    {
      id: 'comp-abc-tech',
      company_name: 'ABC Technologies',
      website: 'https://www.abctechnologies.example',
      location: 'Bengaluru, India',
      industry: 'Information Technology',
      verification_status: 'verified',
      verification_notes: 'Sample record: Reviewed corporate domain registration, published career portal, and verified that official recruitment emails do not request applicant fees. Verification reflects information reviewed on the stated date and is not a blanket guarantee.',
      verification_date: '2026-11-18',
      created_at: '2026-09-12T10:00:00.000Z',
      updated_at: '2026-11-18T14:30:00.000Z',
    },
    {
      id: 'comp-xyz-solutions',
      company_name: 'XYZ Solutions',
      website: 'https://www.xyzsolutions.example',
      location: 'Hyderabad, India',
      industry: 'Business Process Services',
      verification_status: 'under_review',
      verification_notes: 'Sample record: Reviewing submitted complaints regarding third-party WhatsApp recruiters impersonating this company brand.',
      verification_date: null,
      created_at: '2026-10-03T09:15:00.000Z',
      updated_at: '2026-12-08T11:20:00.000Z',
    },
    {
      id: 'comp-bright-future',
      company_name: 'Bright Future Consultancy',
      website: 'https://brightfuture-jobs.example',
      location: 'Delhi NCR, India',
      industry: 'Recruitment Consultancy',
      verification_status: 'reported',
      verification_notes: 'Sample record: Multiple verified user submissions report upfront registration and interview slot charges requested via Telegram and personal UPI accounts.',
      verification_date: '2026-12-10',
      created_at: '2026-08-22T08:00:00.000Z',
      updated_at: '2026-12-10T16:45:00.000Z',
    },
    {
      id: 'comp-meridian-labs',
      company_name: 'Meridian Data Labs',
      website: 'https://meridiandatalabs.example',
      location: 'Pune, India',
      industry: 'Data Analytics & Software',
      verification_status: 'verified',
      verification_notes: 'Sample record: Cross-checked official careers domain, corporate registry listing, and hiring contact policy. Always confirm recruiter email domain independently before sharing documents.',
      verification_date: '2026-11-28',
      created_at: '2026-09-25T13:00:00.000Z',
      updated_at: '2026-11-28T09:00:00.000Z',
    },
    {
      id: 'comp-apex-global',
      company_name: 'Apex Global Hiring Desk',
      website: '',
      location: 'Mumbai, India',
      industry: 'Staffing & Placement',
      verification_status: 'reported',
      verification_notes: 'Sample record: Unregistered website domain reported by multiple freshers requesting refundable security deposits prior to remote onboarding.',
      verification_date: '2026-12-14',
      created_at: '2026-10-18T11:00:00.000Z',
      updated_at: '2026-12-14T15:10:00.000Z',
    },
  ];

  const insertCompany = db.prepare(`
    INSERT INTO companies (id, company_name, website, location, industry, verification_status, verification_notes, verification_date, is_sample, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  for (const c of companies) {
    insertCompany.run(
      c.id, c.company_name, c.website, c.location, c.industry,
      c.verification_status, c.verification_notes, c.verification_date,
      c.created_at, c.updated_at
    );
  }

  const reports = [
    {
      id: 'rep-sample-1',
      report_id: 'VH-2026-104218',
      company_id: 'comp-bright-future',
      company_name: 'Bright Future Consultancy',
      job_role: 'Junior Data Entry Executive',
      offer_source: 'WhatsApp',
      recruiter_name: 'R. Verma (unverified)',
      recruiter_contact: 'Reported personal messaging handle (redacted)',
      job_offer_url: '',
      payment_requested: 1,
      payment_amount: 2500,
      payment_purpose: 'Registration',
      scam_description: 'Sample report: Received an unsolicited offer letter within two hours of messaging on WhatsApp without any interview. The contact demanded an immediate ₹2,500 registration fee promising reimbursement on joining day.',
      status: 'verified',
      admin_notes: 'Sample admin review: Payment demand pattern matches verified fraudulent placement solicitation criteria. Offer letter lacked corporate tax or office registration identifiers.',
      created_at: '2026-12-09T10:20:00.000Z',
      updated_at: '2026-12-10T16:40:00.000Z',
    },
    {
      id: 'rep-sample-2',
      report_id: 'VH-2026-104892',
      company_id: 'comp-bright-future',
      company_name: 'Bright Future Consultancy',
      job_role: 'Remote Customer Support Associate',
      offer_source: 'Telegram',
      recruiter_name: 'HR Desk (unverified)',
      recruiter_contact: 'Reported Telegram channel (redacted)',
      job_offer_url: 'https://brightfuture-jobs.example/apply',
      payment_requested: 1,
      payment_amount: 4200,
      payment_purpose: 'Training',
      scam_description: 'Sample report: After a brief chat-based questionnaire, the recruiter asked for ₹4,200 as a mandatory certification and training kit fee before issuing laptop dispatch details.',
      status: 'verified',
      admin_notes: 'Sample admin review: Corroborated by matching domain references and fee structure from prior verified report.',
      created_at: '2026-12-11T08:45:00.000Z',
      updated_at: '2026-12-12T12:15:00.000Z',
    },
    {
      id: 'rep-sample-3',
      report_id: 'VH-2026-105301',
      company_id: 'comp-apex-global',
      company_name: 'Apex Global Hiring Desk',
      job_role: 'Software Trainee (Remote)',
      offer_source: 'Email',
      recruiter_name: 'A. Nair (unverified)',
      recruiter_contact: 'Free webmail sender (redacted)',
      job_offer_url: '',
      payment_requested: 1,
      payment_amount: 5000,
      payment_purpose: 'Security Deposit',
      scam_description: 'Sample report: Email sent from a personal free email domain offered a guaranteed remote software trainee role with a request for a ₹5,000 refundable equipment security deposit.',
      status: 'verified',
      admin_notes: 'Sample admin review: Confirmed free email domain impersonation and advance security deposit request.',
      created_at: '2026-12-13T14:10:00.000Z',
      updated_at: '2026-12-14T15:05:00.000Z',
    },
    {
      id: 'rep-sample-4',
      report_id: 'VH-2026-105740',
      company_id: 'comp-xyz-solutions',
      company_name: 'XYZ Solutions',
      job_role: 'Operations Coordinator',
      offer_source: 'WhatsApp',
      recruiter_name: 'External Agency Contact',
      recruiter_contact: 'Unverified mobile number (redacted)',
      job_offer_url: '',
      payment_requested: 1,
      payment_amount: 1500,
      payment_purpose: 'Interview',
      scam_description: 'Sample report: Contact claimed to shortlist candidates on behalf of XYZ Solutions and requested ₹1,500 to confirm a final round interview slot. Unclear if affiliated with the actual employer.',
      status: 'under_review',
      admin_notes: 'Sample admin review: Pending confirmation whether this sender is an unauthorized third-party impersonator.',
      created_at: '2026-12-16T09:30:00.000Z',
      updated_at: '2026-12-17T10:00:00.000Z',
    },
    {
      id: 'rep-sample-5',
      report_id: 'VH-2026-106115',
      company_id: 'comp-abc-tech',
      company_name: 'ABC Technologies',
      job_role: 'Frontend Intern',
      offer_source: 'LinkedIn',
      recruiter_name: 'Campus Outreach Team',
      recruiter_contact: 'Official portal submission',
      job_offer_url: 'https://www.abctechnologies.example/careers',
      payment_requested: 0,
      payment_amount: 0,
      payment_purpose: '',
      scam_description: 'Sample report: Submitted a precautionary check after receiving an interview invitation via LinkedIn message pointing to the official careers portal.',
      status: 'rejected',
      admin_notes: 'Sample admin review: Confirmed the linked URL matches the official company careers domain and no fee or personal banking details were requested.',
      created_at: '2026-12-19T11:00:00.000Z',
      updated_at: '2026-12-20T09:40:00.000Z',
    },
  ];

  const insertReport = db.prepare(`
    INSERT INTO reports (
      id, report_id, user_id, company_id, company_name, job_role, offer_source,
      recruiter_name, recruiter_contact, job_offer_url, payment_requested,
      payment_amount, payment_purpose, scam_description, status, admin_notes,
      is_sample, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  for (const r of reports) {
    insertReport.run(
      r.id, r.report_id, sampleReporterId, r.company_id, r.company_name,
      r.job_role, r.offer_source, r.recruiter_name, r.recruiter_contact,
      r.job_offer_url, r.payment_requested, r.payment_amount, r.payment_purpose,
      r.scam_description, r.status, r.admin_notes, r.created_at, r.updated_at
    );
  }

  db.prepare(`
    INSERT INTO admin_audit_logs (
      id, admin_id, target_type, target_id, target_label, action,
      previous_status, new_status, review_notes, created_at
    ) VALUES (?, NULL, 'company', ?, ?, 'verification_update', 'under_review', 'verified', ?, ?)
  `).run(
    'audit-sample-1',
    'comp-abc-tech',
    'ABC Technologies',
    'Sample audit record: Verified official domain and confirmed zero-fee recruitment policy statement.',
    '2026-11-18T14:30:00.000Z'
  );

  db.prepare(`
    INSERT INTO admin_audit_logs (
      id, admin_id, target_type, target_id, target_label, action,
      previous_status, new_status, review_notes, created_at
    ) VALUES (?, NULL, 'report', ?, ?, 'status_change', 'under_review', 'verified', ?, ?)
  `).run(
    'audit-sample-2',
    'rep-sample-1',
    'VH-2026-104218 · Bright Future Consultancy',
    'Sample audit record: Confirmed advance registration fee request pattern from submitted evidence details.',
    '2026-12-10T16:40:00.000Z'
  );
}
