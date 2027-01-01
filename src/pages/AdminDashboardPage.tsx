import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Paperclip, Plus, X, Edit2, ShieldCheck } from 'lucide-react';
import { api, formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatusIndicator } from '../components/StatusIndicator';
import { EvidencePreviewModal } from '../components/EvidencePreviewModal';
import type {
  AdminStats,
  AuditLog,
  Company,
  CompanyStatus,
  EvidenceFile,
  ReportStatus,
  ScamReport,
  User,
} from '../types';

const ADMIN_BG = '/src/assets/images/bg_admin_console_1798816163774.jpg';

type Tab = 'overview' | 'reports' | 'companies' | 'users' | 'audit';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [activeReport, setActiveReport] = useState<ScamReport | null>(null);
  const [reviewStatus, setReviewStatus] = useState<ReportStatus>('under_review');
  const [reviewNotes, setReviewNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const [previewFile, setPreviewFile] = useState<{ reportId: string; file: EvidenceFile } | null>(null);

  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [companyForm, setCompanyForm] = useState({
    companyName: '',
    website: '',
    location: '',
    industry: '',
    verificationStatus: 'under_review' as CompanyStatus,
    verificationNotes: '',
  });
  const [savingCompany, setSavingCompany] = useState(false);

  const [verifyingCompany, setVerifyingCompany] = useState<Company | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<CompanyStatus>('verified');
  const [verifyNotes, setVerifyNotes] = useState('');
  const [savingVerify, setSavingVerify] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, repRes, compRes, usrRes, audRes] = await Promise.all([
        api.get<{ stats: AdminStats; recentAuditLogs: AuditLog[] }>('/admin/dashboard'),
        api.get<{ reports: ScamReport[] }>('/admin/reports'),
        api.get<{ companies: Company[] }>('/companies'),
        api.get<{ users: User[] }>('/admin/users'),
        api.get<{ logs: AuditLog[] }>('/admin/audit-logs'),
      ]);
      setStats(dashRes.data.stats);
      setReports(repRes.data.reports);
      setCompanies(compRes.data.companies);
      setUsers(usrRes.data.users);
      setAuditLogs(audRes.data.logs);
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Unable to load admin console data.'));
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openReportReview = (report: ScamReport) => {
    setActiveReport(report);
    setReviewStatus(report.status);
    setReviewNotes(report.admin_notes || '');
  };

  const handleUpdateReportStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport) return;

    if ((reviewStatus === 'verified' || reviewStatus === 'rejected') && reviewNotes.trim().length < 10) {
      showToast('error', 'Please enter at least 10 characters explaining your verification or rejection decision.');
      return;
    }

    setSavingReview(true);
    try {
      const { data } = await api.put<{ message: string }>(
        `/admin/reports/${activeReport.id}/status`,
        {
          status: reviewStatus,
          adminNotes: reviewNotes.trim(),
        }
      );
      showToast('success', data.message);
      setActiveReport(null);
      await loadAll();
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Unable to update report status.'));
    } finally {
      setSavingReview(false);
    }
  };

  const openAddCompany = () => {
    setEditingCompany(null);
    setCompanyForm({
      companyName: '',
      website: '',
      location: '',
      industry: '',
      verificationStatus: 'under_review',
      verificationNotes: '',
    });
    setShowCompanyForm(true);
  };

  const openEditCompany = (company: Company) => {
    setEditingCompany(company);
    setCompanyForm({
      companyName: company.company_name,
      website: company.website || '',
      location: company.location || '',
      industry: company.industry || '',
      verificationStatus: company.verification_status,
      verificationNotes: company.verification_notes || '',
    });
    setShowCompanyForm(true);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      if (editingCompany) {
        await api.put(`/companies/${editingCompany.id}`, {
          companyName: companyForm.companyName.trim(),
          website: companyForm.website.trim(),
          location: companyForm.location.trim(),
          industry: companyForm.industry.trim(),
        });
        showToast('success', 'Company details updated.');
      } else {
        await api.post('/companies', {
          companyName: companyForm.companyName.trim(),
          website: companyForm.website.trim(),
          location: companyForm.location.trim(),
          industry: companyForm.industry.trim(),
          verificationStatus: companyForm.verificationStatus,
          verificationNotes: companyForm.verificationNotes.trim(),
        });
        showToast('success', 'Company record added.');
      }
      setShowCompanyForm(false);
      await loadAll();
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Unable to save company record.'));
    } finally {
      setSavingCompany(false);
    }
  };

  const openVerifyCompany = (company: Company) => {
    setVerifyingCompany(company);
    setVerifyStatus(company.verification_status);
    setVerifyNotes(company.verification_notes || '');
  };

  const handleVerifyCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingCompany) return;

    if (verifyStatus === 'verified' && verifyNotes.trim().length < 15) {
      showToast(
        'error',
        'Before marking a company as verified, describe what information was checked (minimum 15 characters).'
      );
      return;
    }

    setSavingVerify(true);
    try {
      const { data } = await api.put<{ message: string }>(
        `/admin/companies/${verifyingCompany.id}/verification`,
        {
          verificationStatus: verifyStatus,
          verificationNotes: verifyNotes.trim(),
        }
      );
      showToast('success', data.message);
      setVerifyingCompany(null);
      await loadAll();
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Unable to update company verification.'));
    } finally {
      setSavingVerify(false);
    }
  };

  return (
    <div className="relative flex-1 pb-20 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url('${ADMIN_BG}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-slate-900/72 via-indigo-950/68 to-purple-950/75 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div className="relative bg-gradient-to-r from-[#071130]/90 via-[#17286e]/86 to-[#4c1d95]/86 text-white border-b border-cyan-300/25 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Administrator Console
          </h1>
          <p className="mt-1.5 text-sm text-cyan-100/90">
            Review submitted recruitment scam reports, inspect evidence, manage company records, and maintain the verification audit trail.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Admin sections">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'reports', label: `Reports (${reports.length})` },
                { id: 'companies', label: `Companies (${companies.length})` },
                { id: 'users', label: `Users (${users.length})` },
                { id: 'audit', label: 'Audit Log' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-md'
                    : 'text-slate-200 hover:text-white hover:bg-white/15'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-8">
        {loading && !stats ? (
          <div className="glass-white rounded-2xl p-12 flex items-center justify-center gap-2 text-sm text-slate-700">
            <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
            Loading administrator console...
          </div>
        ) : (
          <>
            {tab === 'overview' && stats && (
              <div className="space-y-8">
                <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 tabular-nums">
                  {[
                    { label: 'Users', value: stats.totalUsers, bg: 'from-blue-600 to-indigo-700' },
                    { label: 'Companies', value: stats.totalCompanies, bg: 'from-purple-600 to-violet-700' },
                    { label: 'Total Reports', value: stats.totalReports, bg: 'from-cyan-600 to-blue-600' },
                    { label: 'Pending', value: stats.pendingReports, bg: 'from-slate-600 to-slate-700' },
                    { label: 'Under Review', value: stats.underReviewReports, bg: 'from-amber-500 to-orange-500' },
                    { label: 'Verified', value: stats.verifiedReports, bg: 'from-emerald-500 to-teal-600' },
                    { label: 'Rejected', value: stats.rejectedReports, bg: 'from-rose-500 to-pink-600' },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className={`card-hover-lift rounded-2xl bg-gradient-to-br text-white p-5 shadow-md ${metric.bg}`}
                    >
                      <p className="text-xs font-semibold text-white/85">{metric.label}</p>
                      <p className="mt-2 text-2xl font-extrabold font-mono">
                        {metric.value}
                      </p>
                    </div>
                  ))}
                </section>

                <section className="glass-white rounded-2xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#0b1638]">Recent Audit Activity</h2>
                    <button
                      type="button"
                      onClick={() => setTab('audit')}
                      className="text-xs font-bold text-purple-700 hover:underline"
                    >
                      View full log
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-xs font-semibold text-cyan-100">
                          <th className="py-3 px-6">Target</th>
                          <th className="py-3 px-6">Status Change</th>
                          <th className="py-3 px-6">Notes</th>
                          <th className="py-3 px-6 text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-indigo-100">
                        {auditLogs.slice(0, 6).map((log) => (
                          <tr key={log.id} className="hover:bg-blue-50/60">
                            <td className="py-3.5 px-6 font-semibold text-[#0b1638]">
                              {log.target_label}
                            </td>
                            <td className="py-3.5 px-6 text-xs text-slate-600 whitespace-nowrap">
                              {log.previous_status ? `${log.previous_status} → ` : ''}
                              <span className="font-bold text-indigo-800">{log.new_status}</span>
                            </td>
                            <td className="py-3.5 px-6 text-slate-600 max-w-md truncate">
                              {log.review_notes}
                            </td>
                            <td className="py-3.5 px-6 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                              {formatDate(log.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {tab === 'reports' && (
              <section className="glass-white rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-indigo-100">
                  <h2 className="text-base font-bold text-[#0b1638]">Submitted Reports Queue</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-xs font-semibold text-cyan-100">
                        <th className="py-3 px-5">Report ID</th>
                        <th className="py-3 px-5">User Name</th>
                        <th className="py-3 px-5">Company &amp; Role</th>
                        <th className="py-3 px-5 text-right">Payment</th>
                        <th className="py-3 px-5">Submitted</th>
                        <th className="py-3 px-5">Status</th>
                        <th className="py-3 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100">
                      {reports.map((report) => (
                        <tr key={report.id} className="hover:bg-blue-50/60">
                          <td className="py-3.5 px-5 font-mono text-xs font-semibold text-indigo-700 tabular-nums whitespace-nowrap">
                            {report.report_id}
                          </td>
                          <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                            {report.user_name || 'Community User'}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="font-bold text-[#0b1638]">{report.company_name}</div>
                            <div className="text-xs text-slate-500">
                              {report.job_role}
                              {report.evidence_files && report.evidence_files.length > 0 && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>{report.evidence_files.length} file(s)</span>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                            {report.payment_requested ? formatCurrency(report.payment_amount) : 'None'}
                          </td>
                          <td className="py-3.5 px-5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDate(report.created_at)}
                          </td>
                          <td className="py-3.5 px-5">
                            <StatusIndicator status={report.status} />
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openReportReview(report)}
                              className="font-semibold text-purple-700 hover:text-cyan-700 hover:underline"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === 'companies' && (
              <section className="glass-white rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between gap-4">
                  <h2 className="text-base font-bold text-[#0b1638]">Company Records Management</h2>
                  <button
                    type="button"
                    onClick={openAddCompany}
                    className="btn-gradient-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add Company
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-xs font-semibold text-cyan-100">
                        <th className="py-3 px-5">Company Name</th>
                        <th className="py-3 px-5">Industry &amp; Location</th>
                        <th className="py-3 px-5 text-right">Complaints</th>
                        <th className="py-3 px-5">Status</th>
                        <th className="py-3 px-5">Verified Date</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100">
                      {companies.map((company) => (
                        <tr key={company.id} className="hover:bg-blue-50/60">
                          <td className="py-3.5 px-5 font-bold text-[#0b1638]">
                            {company.company_name}
                          </td>
                          <td className="py-3.5 px-5 text-slate-600 text-xs">
                            {company.industry || '—'} · {company.location || '—'}
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono text-xs font-semibold tabular-nums">
                            {company.total_complaints} ({company.payment_complaints} fee)
                          </td>
                          <td className="py-3.5 px-5">
                            <StatusIndicator status={company.verification_status} />
                          </td>
                          <td className="py-3.5 px-5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {company.verification_date ? formatDate(company.verification_date) : '—'}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-3">
                            <button
                              type="button"
                              onClick={() => openEditCompany(company)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                            >
                              <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => openVerifyCompany(company)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:underline"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Verify Status
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === 'users' && (
              <section className="glass-white rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-indigo-100">
                  <h2 className="text-base font-bold text-[#0b1638]">Registered Accounts</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-xs font-semibold text-cyan-100">
                        <th className="py-3 px-6">Name</th>
                        <th className="py-3 px-6">Email</th>
                        <th className="py-3 px-6">Mobile</th>
                        <th className="py-3 px-6">Role</th>
                        <th className="py-3 px-6 text-right">Reports</th>
                        <th className="py-3 px-6 text-right">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-blue-50/60">
                          <td className="py-3.5 px-6 font-semibold text-[#0b1638]">{u.name}</td>
                          <td className="py-3.5 px-6 text-slate-600">{u.email}</td>
                          <td className="py-3.5 px-6 font-mono text-xs text-slate-600 tabular-nums">
                            {u.mobile}
                          </td>
                          <td className="py-3.5 px-6 capitalize text-xs font-semibold text-indigo-700">
                            {u.role}
                          </td>
                          <td className="py-3.5 px-6 text-right font-mono text-xs font-semibold tabular-nums">
                            {u.report_count ?? 0}
                          </td>
                          <td className="py-3.5 px-6 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDate(u.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === 'audit' && (
              <section className="glass-white rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-indigo-100">
                  <h2 className="text-base font-bold text-[#0b1638]">Administrator Audit Trail</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-xs font-semibold text-cyan-100">
                        <th className="py-3 px-5">Admin</th>
                        <th className="py-3 px-5">Type</th>
                        <th className="py-3 px-5">Target</th>
                        <th className="py-3 px-5">Change</th>
                        <th className="py-3 px-5">Review Notes</th>
                        <th className="py-3 px-5 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-blue-50/60">
                          <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                            {log.admin_name || 'System Archive'}
                          </td>
                          <td className="py-3.5 px-5 capitalize text-xs text-slate-600">
                            {log.target_type}
                          </td>
                          <td className="py-3.5 px-5 font-semibold text-[#0b1638]">
                            {log.target_label}
                          </td>
                          <td className="py-3.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                            {log.previous_status ? `${log.previous_status} → ` : ''}
                            <strong className="text-indigo-800">{log.new_status}</strong>
                          </td>
                          <td className="py-3.5 px-5 text-slate-600 max-w-sm">
                            {log.review_notes}
                          </td>
                          <td className="py-3.5 px-5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDate(log.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Report Review Modal */}
      {activeReport && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d24]/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Review report ${activeReport.report_id}`}
        >
          <div className="bg-white rounded-3xl border border-indigo-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-white">
              <div>
                <p className="font-mono text-xs text-cyan-200">{activeReport.report_id}</p>
                <h3 className="text-lg font-bold">
                  {activeReport.company_name} — {activeReport.job_role}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveReport(null)}
                className="p-2 text-cyan-100 hover:text-white rounded-lg hover:bg-white/15"
                aria-label="Close review modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-4 text-xs text-slate-600">
                <div>
                  <span className="block text-slate-500">Submitted by</span>
                  <strong className="text-slate-900">
                    {activeReport.user_name} ({activeReport.user_email})
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-500">Offer Source &amp; Fee</span>
                  <strong className="text-slate-900">
                    {activeReport.offer_source} ·{' '}
                    {activeReport.payment_requested
                      ? `${formatCurrency(activeReport.payment_amount)} (${activeReport.payment_purpose})`
                      : 'No fee requested'}
                  </strong>
                </div>
              </div>

              <div className="pt-3 border-t border-indigo-100">
                <h4 className="text-xs font-bold text-slate-700 mb-1">Description</h4>
                <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {activeReport.scam_description}
                </p>
              </div>

              <div className="pt-3 border-t border-indigo-100">
                <h4 className="text-xs font-bold text-slate-700 mb-2">Evidence Files</h4>
                {activeReport.evidence_files && activeReport.evidence_files.length > 0 ? (
                  <ul className="space-y-1.5">
                    {activeReport.evidence_files.map((file) => (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() => setPreviewFile({ reportId: activeReport.id, file })}
                          className="inline-flex items-center gap-2 text-sm font-medium text-purple-700 hover:text-cyan-700 hover:underline"
                        >
                          <Paperclip className="w-4 h-4" aria-hidden="true" />
                          <span>{file.original_name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">No evidence files uploaded.</p>
                )}
              </div>

              <form onSubmit={handleUpdateReportStatus} className="pt-4 border-t border-indigo-100 space-y-4">
                <div>
                  <label htmlFor="reviewStatus" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Decision Status
                  </label>
                  <select
                    id="reviewStatus"
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value as ReportStatus)}
                    className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm bg-white focus:border-purple-500 focus:outline-none"
                  >
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="reviewNotes" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Admin Review Notes (Required for Verified / Rejected)
                  </label>
                  <textarea
                    id="reviewNotes"
                    rows={3}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Document what evidence or facts were checked before changing this status..."
                    className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveReport(null)}
                    className="px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingReview}
                    className="btn-gradient-primary px-5 py-2 text-sm font-semibold text-white rounded-xl disabled:opacity-60"
                  >
                    {savingReview ? 'Saving...' : 'Save Review Decision'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Company Modal */}
      {showCompanyForm && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d24]/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-indigo-200 w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-white">
              <h3 className="text-lg font-bold">
                {editingCompany ? 'Edit Company Details' : 'Add Company Record'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCompanyForm(false)}
                className="p-2 text-cyan-100 hover:text-white"
                aria-label="Close company modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCompany} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Company Name</label>
                <input
                  type="text"
                  required
                  value={companyForm.companyName}
                  onChange={(e) => setCompanyForm((p) => ({ ...p, companyName: e.target.value }))}
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Official Website</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={companyForm.website}
                  onChange={(e) => setCompanyForm((p) => ({ ...p, website: e.target.value }))}
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Location</label>
                  <input
                    type="text"
                    value={companyForm.location}
                    onChange={(e) => setCompanyForm((p) => ({ ...p, location: e.target.value }))}
                    className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 focus:border-purple-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Industry</label>
                  <input
                    type="text"
                    value={companyForm.industry}
                    onChange={(e) => setCompanyForm((p) => ({ ...p, industry: e.target.value }))}
                    className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              {!editingCompany && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">Initial Status</label>
                    <select
                      value={companyForm.verificationStatus}
                      onChange={(e) =>
                        setCompanyForm((p) => ({
                          ...p,
                          verificationStatus: e.target.value as CompanyStatus,
                        }))
                      }
                      className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 bg-white focus:border-purple-500 focus:outline-none"
                    >
                      <option value="under_review">Under Review</option>
                      <option value="verified">Verified</option>
                      <option value="reported">Reported</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      Verification Notes
                    </label>
                    <textarea
                      rows={3}
                      value={companyForm.verificationNotes}
                      onChange={(e) =>
                        setCompanyForm((p) => ({ ...p, verificationNotes: e.target.value }))
                      }
                      placeholder="Describe what information was reviewed..."
                      className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCompanyForm(false)}
                  className="px-4 py-2 font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCompany}
                  className="btn-gradient-primary px-5 py-2 font-semibold text-white rounded-xl disabled:opacity-60"
                >
                  {savingCompany ? 'Saving...' : 'Save Company'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify Company Modal */}
      {verifyingCompany && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d24]/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-indigo-200 w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-white">
              <h3 className="text-lg font-bold">
                Update Verification — {verifyingCompany.company_name}
              </h3>
              <button
                type="button"
                onClick={() => setVerifyingCompany(null)}
                className="p-2 text-cyan-100 hover:text-white"
                aria-label="Close verification modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleVerifyCompany} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Verification Status</label>
                <select
                  value={verifyStatus}
                  onChange={(e) => setVerifyStatus(e.target.value as CompanyStatus)}
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 bg-white focus:border-purple-500 focus:outline-none"
                >
                  <option value="verified">Verified</option>
                  <option value="under_review">Under Review</option>
                  <option value="reported">Reported</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  What information was checked? (Required for Verified)
                </label>
                <textarea
                  rows={4}
                  required
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Specify domain checks, corporate registry confirmation, or complaint evidence reviewed..."
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setVerifyingCompany(null)}
                  className="px-4 py-2 font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVerify}
                  className="btn-gradient-primary px-5 py-2 font-semibold text-white rounded-xl disabled:opacity-60"
                >
                  {savingVerify ? 'Updating...' : 'Update Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewFile && (
        <EvidencePreviewModal
          reportId={previewFile.reportId}
          file={previewFile.file}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </div>
  );
}
