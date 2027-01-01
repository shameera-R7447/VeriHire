import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Flag, Loader2, Briefcase, Calendar, Mail, ShieldAlert } from 'lucide-react';
import { api, formatCurrency, formatDate, getErrorMessage, safeExternalHref } from '../services/api';
import { StatusIndicator } from '../components/StatusIndicator';
import type { Company, ScamReport } from '../types';

const CHECK_BG = '/src/assets/images/bg_check_company_1798683858790.jpg';

export function CompanyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [company, setCompany] = useState<Company | null>(null);
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');

    api
      .get<{ company: Company; reports: ScamReport[] }>(`/companies/${id}`)
      .then((res) => {
        if (!active) return;
        setCompany(res.data.company);
        setReports(res.data.reports);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to load company record.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex-1 bg-gradient-to-br from-sky-50 via-blue-50 to-purple-100 px-5 py-24 flex items-center justify-center gap-2 text-sm text-slate-700">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
        Loading company trust details...
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="flex-1 bg-gradient-to-br from-sky-50 via-blue-50 to-purple-100 px-5 py-20 text-center">
        <div className="glass-white max-w-xl mx-auto rounded-3xl p-10">
          <h1 className="text-xl font-bold text-[#0b1638]">Company Record Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{error || 'This company could not be found.'}</p>
          <Link
            to="/check-company"
            className="btn-gradient-primary mt-6 inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white rounded-xl"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Search
          </Link>
        </div>
      </div>
    );
  }

  const websiteHref = safeExternalHref(company.website);
  const careersHref = safeExternalHref(company.careers_url);

  const meter =
    company.verification_status === 'verified' && company.verified_reports === 0
      ? { bar: 'from-emerald-500 to-teal-500', width: '90%', label: 'Verified Company Identity', color: 'text-emerald-700' }
      : company.verification_status === 'reported'
      ? { bar: 'from-red-500 to-rose-500', width: '28%', label: 'Reported — Active Risk Complaints', color: 'text-red-700' }
      : company.verification_status === 'under_review'
      ? { bar: 'from-orange-500 to-amber-500', width: '56%', label: 'Under Review — Pending Verification', color: 'text-orange-700' }
      : { bar: 'from-slate-400 to-slate-500', width: '40%', label: 'Insufficient Information', color: 'text-slate-600' };

  return (
    <div className="relative flex-1 pb-20 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url('${CHECK_BG}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-sky-100/86 via-blue-100/78 to-purple-100/85 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-10 space-y-8">
        <Link
          to="/check-company"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-900 bg-white/80 px-3.5 py-2 rounded-xl border border-white hover:bg-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Company Search
        </Link>

        {/* Glass Company Profile */}
        <section className="glass-white rounded-3xl p-7 sm:p-9">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="space-y-2.5">
              <StatusIndicator status={company.verification_status} />
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0b1638]">
                {company.company_name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-slate-600">
                <span>{company.industry || 'Industry not specified'}</span>
                <span aria-hidden="true">·</span>
                <span>{company.location || 'Location not specified'}</span>
                {company.founded_year && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                      Founded {company.founded_year}
                    </span>
                  </>
                )}
                {company.official_email_domain && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold font-mono text-xs bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    Official email: {company.official_email_domain}
                  </span>
                )}
                {company.is_sample && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Predefined demonstration record</span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1">
                {websiteHref ? (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-purple-700 hover:underline"
                  >
                    {company.website}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="text-sm text-slate-500">No official website on record.</p>
                )}
                {careersHref && (
                  <a
                    href={careersHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-blue-700 hover:underline"
                  >
                    <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                    Official Careers Portal
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <Link
              to={`/report-scam?company=${encodeURIComponent(company.company_name)}`}
              className="btn-gradient-orange inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap shrink-0 self-start"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              Report This Company
            </Link>
          </div>

          {/* Trust & Risk Visual Bar */}
          <div className="mt-7 p-4 rounded-2xl bg-slate-50/90 border border-indigo-100">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold mb-2">
              <span className={meter.color}>{meter.label}</span>
              <span className="text-slate-500 tabular-nums">
                {company.verification_date
                  ? `Reviewed ${formatDate(company.verification_date)}`
                  : 'Pending review date'}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${meter.bar}`}
                style={{ width: meter.width }}
              />
            </div>
          </div>

          {/* Colourful Stat Cards */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100/80 border border-blue-200 p-5">
              <p className="text-xs font-semibold text-blue-800">Total Submitted Complaints</p>
              <p className="mt-1 text-3xl font-extrabold text-[#0b1638] font-mono">
                {company.total_complaints}
              </p>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-100/80 border border-orange-200 p-5">
              <p className="text-xs font-semibold text-orange-800">Payment-Related Complaints</p>
              <p className="mt-1 text-3xl font-extrabold text-[#0b1638] font-mono">
                {company.payment_complaints}
              </p>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-100/80 border border-teal-200 p-5">
              <p className="text-xs font-semibold text-teal-800">Admin-Reviewed Reports</p>
              <p className="mt-1 text-3xl font-extrabold text-[#0b1638] font-mono">
                {company.reviewed_reports}
              </p>
            </div>
          </div>

          {/* Verification Notes */}
          <div className="mt-7 pt-6 border-t border-indigo-100 space-y-2">
            <h2 className="text-sm font-bold text-[#0b1638]">
              Available Verification Information
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {company.verification_notes ||
                'No administrator verification notes have been recorded yet.'}
            </p>
            {company.fraud_advisory && (
              <div className="mt-4 rounded-2xl bg-gradient-to-r from-emerald-50/90 to-sky-50/90 border border-emerald-200 p-4 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                    Official Recruitment Fraud Advisory
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{company.fraud_advisory}</p>
                </div>
              </div>
            )}
            <p className="text-xs text-slate-500 pt-1 leading-relaxed">
              Important: User-submitted complaints are kept separate from administrator-confirmed findings. A verified status is not a guarantee that every outreach using this company&apos;s name is genuine—always check the recruiter&apos;s official domain.
            </p>
          </div>
        </section>

        {/* Related Reviewed Reports */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#0b1638]">
            Reviewed Reports Linked to This Company
          </h2>

          {reports.length === 0 ? (
            <div className="glass-white rounded-2xl p-8 text-center">
              <div className="flex justify-center mb-2">
                <StatusIndicator status="no_reports" />
              </div>
              <p className="text-sm text-slate-600">
                No reviewed reports are listed for this company yet. Absence of reports does not guarantee safety.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <article
                  key={report.report_id}
                  className="glass-white rounded-2xl p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                        {report.report_id}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-bold text-[#0b1638]">{report.job_role}</span>
                      {report.is_sample && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-xs text-slate-500">Sample record</span>
                        </>
                      )}
                    </div>
                    <StatusIndicator status={report.status} />
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {report.scam_description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
                    <span>Source: {report.offer_source}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Payment requested:{' '}
                      {report.payment_requested
                        ? `${formatCurrency(report.payment_amount)} (${report.payment_purpose || 'Other'})`
                        : 'No'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Updated {formatDate(report.updated_at)}</span>
                  </div>

                  {report.admin_notes && (
                    <div className="pt-3 border-t border-indigo-100 text-sm">
                      <span className="font-bold text-[#0b1638]">Admin review note: </span>
                      <span className="text-slate-700">{report.admin_notes}</span>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
