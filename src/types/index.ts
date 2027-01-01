export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  created_at: string;
  report_count?: number;
}

export type CompanyStatus = 'verified' | 'under_review' | 'reported';
export type ReportStatus = 'pending' | 'under_review' | 'verified' | 'rejected';

export interface Company {
  id: string;
  company_name: string;
  aliases?: string;
  website: string;
  careers_url?: string;
  location: string;
  industry: string;
  founded_year?: string;
  official_email_domain?: string;
  fraud_advisory?: string;
  verification_status: CompanyStatus;
  verification_notes: string;
  verification_date: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  total_complaints: number;
  payment_complaints: number;
  reviewed_reports: number;
  verified_reports: number;
}

export type WebPresenceAssessment = 'established' | 'limited' | 'warning_signals' | 'not_found';

export interface WebSource {
  url: string;
  title: string;
}

export interface CompanyWebLookup {
  officialName: string;
  websiteFound: boolean;
  officialWebsite: string;
  careersUrl: string;
  industry: string;
  headquarters: string;
  founded: string;
  overview: string;
  webPresenceAssessment: WebPresenceAssessment;
  recruitmentSafetyNotes: string;
  verificationChecklist: string[];
  sources: WebSource[];
  checkedAt: string;
}

export interface EvidenceFile {
  id: string;
  report_id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface ScamReport {
  id: string;
  report_id: string;
  user_id?: string;
  company_id?: string | null;
  company_name: string;
  job_role: string;
  offer_source: string;
  recruiter_name?: string;
  recruiter_contact?: string;
  job_offer_url?: string;
  payment_requested: boolean;
  payment_amount: number;
  payment_purpose: string;
  scam_description: string;
  status: ReportStatus;
  admin_notes: string;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  evidence_files?: EvidenceFile[];
  user_name?: string;
  user_email?: string;
  reporter_name?: string;
  reporter_email?: string;
}

export interface AuditLog {
  id: string;
  admin_id: string | null;
  admin_name?: string | null;
  target_type: 'report' | 'company';
  target_id: string;
  target_label: string;
  action: string;
  previous_status: string;
  new_status: string;
  review_notes: string;
  created_at: string;
}

export interface AdminStats {
  totalUsers: number;
  totalCompanies: number;
  totalReports: number;
  pendingReports: number;
  underReviewReports: number;
  verifiedReports: number;
  rejectedReports: number;
}
