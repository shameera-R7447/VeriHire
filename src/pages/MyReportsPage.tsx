import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Plus, Trash2, Paperclip, X } from 'lucide-react';
import { api, formatCurrency, formatDate, getErrorMessage, safeExternalHref } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatusIndicator } from '../components/StatusIndicator';
import { EvidencePreviewModal } from '../components/EvidencePreviewModal';
import type { EvidenceFile, ScamReport } from '../types';

const MY_REPORTS_BG = '/src/assets/images/bg_my_reports_1798816164049.jpg';

export function MyReportsPage() {
  const { showToast } = useToast();
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<ScamReport | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<{ reportId: string; file: EvidenceFile } | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<{ reports: ScamReport[] }>('/reports/my-reports');
      setReports(data.reports);
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Unable to load your reports.'));
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleDelete = async (report: ScamReport) => {
    setDeletingId(report.id);
    try {
      await api.delete(`/reports/${report.id}`);
      setReports((prev) => prev.filter((item) => item.id !== report.id));
      if (selectedReport?.id === report.id) {
        setSelectedReport(null);
      }
      showToast('success', 'Pending report deleted.');
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Unable to delete this report.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="relative flex-1 pb-20 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url('${MY_REPORTS_BG}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-sky-100/76 via-indigo-50/70 to-teal-100/72 backdrop-blur-[2px]"
        aria-hidden="true"
      />
      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-10 space-y-8">
        <div className="glass-white rounded-3xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-blue-700 to-purple-700 bg-clip-text text-transparent">
              My Submitted Reports
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Track review progress, read administrator feedback, inspect uploaded evidence, or remove pending reports.
            </p>
          </div>
          <Link
            to="/report-scam"
            className="btn-gradient-orange inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Report
          </Link>
        </div>

        <div className="glass-white rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-sm text-slate-700">
              <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
              Loading your reports...
            </div>
          ) : reports.length === 0 ? (
            <div className="p-12 text-center">
              <h2 className="text-base font-bold text-[#0b1638]">No reports submitted yet</h2>
              <p className="mt-1.5 text-sm text-slate-600">
                When you report a suspicious job offer, it will appear here with its unique tracking ID.
              </p>
              <Link
                to="/report-scam"
                className="btn-gradient-primary mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl"
              >
                Submit Your First Report
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-xs font-semibold text-cyan-100">
                    <th className="py-3.5 px-5">Report ID</th>
                    <th className="py-3.5 px-5">Company</th>
                    <th className="py-3.5 px-5">Job Role</th>
                    <th className="py-3.5 px-5">Submitted</th>
                    <th className="py-3.5 px-5 text-right">Payment</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-100 text-sm">
                  {reports.map((report) => (
                    <tr key={report.id} className="hover:bg-blue-50/70 transition-colors">
                      <td className="py-4 px-5 font-mono text-xs font-semibold text-indigo-700 tabular-nums whitespace-nowrap">
                        {report.report_id}
                      </td>
                      <td className="py-4 px-5 font-bold text-[#0b1638]">
                        {report.company_name}
                      </td>
                      <td className="py-4 px-5 text-slate-700">{report.job_role}</td>
                      <td className="py-4 px-5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(report.created_at)}
                      </td>
                      <td className="py-4 px-5 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-slate-800">
                        {report.payment_requested ? formatCurrency(report.payment_amount) : 'No'}
                      </td>
                      <td className="py-4 px-5">
                        <StatusIndicator status={report.status} />
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedReport(report)}
                          className="text-sm font-semibold text-purple-700 hover:text-cyan-700 hover:underline mr-3"
                        >
                          View Details
                        </button>
                        {report.status === 'pending' && (
                          <button
                            type="button"
                            disabled={deletingId === report.id}
                            onClick={() => handleDelete(report)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selectedReport && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d24]/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Report details ${selectedReport.report_id}`}
        >
          <div className="bg-white rounded-3xl border border-indigo-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-4 px-6 py-4 bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-white">
              <div>
                <p className="font-mono text-xs text-cyan-200 tabular-nums">
                  {selectedReport.report_id}
                </p>
                <h2 className="text-lg font-bold">
                  {selectedReport.company_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-2 text-cyan-100 hover:text-white rounded-lg hover:bg-white/15"
                aria-label="Close report details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <StatusIndicator status={selectedReport.status} />
                <span className="text-xs text-slate-500 tabular-nums">
                  Submitted {formatDate(selectedReport.created_at)}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-indigo-100">
                <div>
                  <dt className="text-xs text-slate-500">Job Role</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{selectedReport.job_role}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Offer Source</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{selectedReport.offer_source}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Recruiter Name</dt>
                  <dd className="text-slate-800 mt-0.5">
                    {selectedReport.recruiter_name || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Recruiter Contact</dt>
                  <dd className="text-slate-800 mt-0.5">
                    {selectedReport.recruiter_contact || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Payment Requested</dt>
                  <dd className="font-mono text-xs font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {selectedReport.payment_requested
                      ? `${formatCurrency(selectedReport.payment_amount)} (${selectedReport.payment_purpose || 'Other'})`
                      : 'No'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Offer URL</dt>
                  <dd className="mt-0.5 truncate">
                    {safeExternalHref(selectedReport.job_offer_url) ? (
                      <a
                        href={safeExternalHref(selectedReport.job_offer_url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        {selectedReport.job_offer_url}
                      </a>
                    ) : (
                      <span className="text-slate-500">None provided</span>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-indigo-100">
                <h3 className="text-xs font-bold text-slate-700 mb-1.5">Description</h3>
                <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {selectedReport.scam_description}
                </p>
              </div>

              {selectedReport.admin_notes && (
                <div className="p-4 rounded-xl bg-indigo-50/80 border border-indigo-100">
                  <h3 className="text-xs font-bold text-indigo-900 mb-1">
                    Administrator Feedback
                  </h3>
                  <p className="text-slate-800 leading-relaxed">{selectedReport.admin_notes}</p>
                </div>
              )}

              <div className="pt-3 border-t border-indigo-100">
                <h3 className="text-xs font-bold text-slate-700 mb-2">Uploaded Evidence</h3>
                {selectedReport.evidence_files && selectedReport.evidence_files.length > 0 ? (
                  <ul className="space-y-2">
                    {selectedReport.evidence_files.map((file) => (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewFile({ reportId: selectedReport.id, file })
                          }
                          className="inline-flex items-center gap-2 text-sm font-medium text-purple-700 hover:text-cyan-700 hover:underline"
                        >
                          <Paperclip className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{file.original_name}</span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            ({(file.size_bytes / 1024).toFixed(0)} KB)
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">No evidence files attached.</p>
                )}
              </div>
            </div>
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
