import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  ShieldAlert,
  BookOpen,
  ShieldCheck,
  FileSearch,
  BadgeAlert,
  GlobeLock,
  MessageSquareWarning,
  Wallet,
} from 'lucide-react';
import { api, formatCurrency, formatDate } from '../services/api';
import { StatusIndicator } from '../components/StatusIndicator';
import type { ScamReport } from '../types';

const HERO_BG = '/src/assets/images/bg_home_cyber_1798683859933.jpg';
const REVIEW_IMAGE = '/src/assets/images/safety_verification_review_1798683134513.jpg';
const CAMPUS_IMAGE = '/src/assets/images/campus_career_prep_1798683134967.jpg';

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Search the company record',
    body: 'Look up any employer or consultancy by name to see verification notes, review dates, total complaints, and payment-related reports.',
    Icon: FileSearch,
    gradient: 'from-cyan-50 via-sky-50 to-blue-100/80',
    border: 'border-cyan-200/80 hover:border-cyan-400',
    iconBg: 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white',
    stepColor: 'text-cyan-700',
  },
  {
    step: '02.',
    title: 'Submit suspicious offers with evidence',
    body: 'If a recruiter demands money or sends an unsolicited offer, log the offer source, amount requested, and attach up to four screenshots or PDFs.',
    Icon: ShieldAlert,
    gradient: 'from-violet-50 via-purple-50 to-fuchsia-100/80',
    border: 'border-purple-200/80 hover:border-purple-400',
    iconBg: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white',
    stepColor: 'text-purple-700',
  },
  {
    step: '03.',
    title: 'Administrator review & audit trail',
    body: 'Administrators inspect submitted evidence separately from public complaints and publish reviewed outcomes with clear dates and explanations.',
    Icon: ShieldCheck,
    gradient: 'from-teal-50 via-emerald-50 to-cyan-100/80',
    border: 'border-teal-200/80 hover:border-teal-400',
    iconBg: 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white',
    stepColor: 'text-teal-700',
  },
];

const COMMON_SCAMS = [
  {
    title: 'Registration & interview fees',
    detail: 'Advance charges demanded before scheduling an interview or releasing an offer letter.',
    Icon: Wallet,
    bg: 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200/80',
    iconColor: 'text-orange-600',
  },
  {
    title: 'WhatsApp & Telegram job offers',
    detail: 'Unsolicited high-salary remote offers sent from personal numbers with no official domain.',
    Icon: MessageSquareWarning,
    bg: 'bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200/80',
    iconColor: 'text-purple-600',
  },
  {
    title: 'Training kit & laptop deposits',
    detail: 'Requests for refundable security deposits to ship work equipment or unlock onboarding.',
    Icon: BadgeAlert,
    bg: 'bg-gradient-to-r from-cyan-50 to-sky-50 border-cyan-200/80',
    iconColor: 'text-cyan-700',
  },
  {
    title: 'Fake recruitment websites',
    detail: 'Look-alike portals that imitate established brands to harvest personal and banking details.',
    Icon: GlobeLock,
    bg: 'bg-gradient-to-r from-rose-50 to-pink-50 border-rose-200/80',
    iconColor: 'text-rose-600',
  },
];

const SAFETY_TIPS = [
  'Never pay money simply to obtain an interview, offer letter, or joining kit.',
  'Verify the employer through independent official sources and corporate websites.',
  'Be cautious of urgent payment deadlines delivered through messaging apps.',
  'Never share OTPs, net-banking passwords, or debit card credentials with recruiters.',
  'Do not assume an employer is trustworthy solely because no complaints appear yet.',
];

export function HomePage() {
  const [recentReports, setRecentReports] = useState<ScamReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get<{ reports: ScamReport[] }>('/reports')
      .then((res) => {
        if (active) setRecentReports(res.data.reports.slice(0, 5));
      })
      .catch(() => {
        if (active) setRecentReports([]);
      })
      .finally(() => {
        if (active) setLoadingReports(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-gradient-to-b from-slate-50 via-blue-50/40 to-purple-50/50">
      {/* Full-Width Cybersecurity Hero with Navy-Blue-Purple Gradient Overlay */}
      <section className="relative text-white overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url('${HERO_BG}')` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#060f2e]/90 via-[#152469]/80 to-[#4a1a7a]/78"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-12 right-12 w-72 h-72 rounded-full bg-cyan-400/20 blur-3xl animate-glow-soft"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 left-1/4 w-96 h-96 rounded-full bg-purple-500/25 blur-3xl animate-glow-soft"
          aria-hidden="true"
        />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-semibold text-cyan-300 tracking-wide mb-4">
              Verify Before You Apply. Stay Safe from Recruitment Scams.
            </p>
            <h1 className="font-display font-extrabold tracking-tight text-balance text-white leading-[1.08] text-[clamp(2.4rem,4.8vw,3.75rem)] drop-shadow-sm">
              Don&apos;t Fall for{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-sky-200 to-orange-300 bg-clip-text text-transparent">
                Fake Job Offers!
              </span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-100/95 max-w-xl leading-relaxed">
              Check recruitment information, discover reported job scams and help protect other job seekers.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link
                to="/check-company"
                className="btn-gradient-primary inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                Check Company
              </Link>
              <Link
                to="/report-scam"
                className="btn-gradient-orange inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                Report a Scam
              </Link>
              <Link
                to="/safety-tips"
                className="inline-flex items-center gap-1.5 px-4 py-3.5 text-sm font-semibold text-cyan-100 bg-white/10 backdrop-blur-sm border border-white/25 rounded-xl hover:bg-white/20 transition-all whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Learn About Job Scams
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="glass-dark rounded-2xl p-6 sm:p-7 w-full max-w-md space-y-5 animate-float-slow">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 flex items-center justify-center shadow-[0_0_24px_rgba(6,182,212,0.5)]">
                  <ShieldCheck className="w-7 h-7 text-white" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Recruitment Protection</h2>
                  <p className="text-xs text-cyan-200/90">Independent check before you reply</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className="rounded-xl bg-white/10 border border-cyan-300/20 px-4 py-3 flex items-center justify-between">
                  <span className="text-slate-200">Company verification records</span>
                  <span className="text-xs font-semibold text-emerald-300">Active</span>
                </div>
                <div className="rounded-xl bg-white/10 border border-purple-300/20 px-4 py-3 flex items-center justify-between">
                  <span className="text-slate-200">Private evidence uploads</span>
                  <span className="text-xs font-semibold text-cyan-300">Protected</span>
                </div>
                <div className="rounded-xl bg-white/10 border border-orange-300/20 px-4 py-3 flex items-center justify-between">
                  <span className="text-slate-200">Admin-reviewed scam alerts</span>
                  <span className="text-xs font-semibold text-orange-300">Audited</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How VeriHire Works — Pastel Gradient Cards */}
      <section className="relative py-20 overflow-hidden bg-gradient-to-br from-white via-sky-50/70 to-purple-50/70 border-b border-indigo-100">
        <div
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-purple-200/30 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-blue-800 to-purple-700 bg-clip-text text-transparent">
              How VeriHire Works
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Every record separates user-submitted complaints from administrator-verified findings so job seekers can evaluate offers clearly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.Icon;
              return (
                <div
                  key={item.step}
                  className={`card-hover-lift rounded-2xl border bg-gradient-to-br ${item.gradient} ${item.border} p-7 shadow-sm`}
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md ${item.iconBg}`}>
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <span className={`font-mono text-sm font-semibold tabular-nums ${item.stepColor}`}>
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0b1638]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Recruitment Verification Matters */}
      <section className="py-20 bg-gradient-to-r from-indigo-950 via-[#102359] to-[#1e1b4b] text-white relative overflow-hidden">
        <div
          className="pointer-events-none absolute top-0 left-1/3 w-80 h-80 rounded-full bg-teal-500/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-cyan-300/30 shadow-[0_24px_60px_-20px_rgba(6,182,212,0.4)] aspect-[4/3]">
              <img
                src={REVIEW_IMAGE}
                alt="Compliance workspace with printed documents reviewed during employer verification"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-balance">
              Why Recruitment{' '}
              <span className="bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent">
                Verification Matters
              </span>
            </h2>
            <p className="text-slate-200 leading-relaxed max-w-2xl">
              Students and freshers frequently receive urgent offer messages claiming limited interview slots or mandatory refundable deposits. Checking company records before replying helps you pause, cross-verify official domains, and avoid financial loss.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-cyan-300/25 p-5">
                <h3 className="text-base font-bold text-cyan-200">No automatic blame</h3>
                <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">
                  An unknown company is never labeled fraudulent automatically. Missing records simply mean no complaints have been filed yet.
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-purple-300/25 p-5">
                <h3 className="text-base font-bold text-purple-200">Transparent verification</h3>
                <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">
                  Verified companies always display the date of review and what specific information the administrator checked.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Common Scams & Safety Tips */}
      <section className="py-20 bg-gradient-to-br from-sky-50 via-white to-purple-50 border-b border-indigo-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-purple-800 to-blue-700 bg-clip-text text-transparent">
                Common Recruitment Scams
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                Recognize the most frequently reported patterns before sending fees or identity documents.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4">
              {COMMON_SCAMS.map((scam) => {
                const Icon = scam.Icon;
                return (
                  <div
                    key={scam.title}
                    className={`card-hover-lift rounded-2xl border p-5 flex items-start gap-4 ${scam.bg}`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0">
                      <Icon className={`w-5 h-5 ${scam.iconColor}`} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#0b1638]">{scam.title}</h3>
                      <p className="mt-1 text-sm text-slate-700 leading-relaxed">{scam.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-7">
            <div className="glass-white rounded-2xl p-7">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0b1638]">
                Safety Tips for Job Seekers
              </h2>
              <ul className="mt-5 space-y-3.5 text-sm text-slate-700 leading-relaxed">
                {SAFETY_TIPS.map((tip, idx) => (
                  <li key={tip} className="flex items-start gap-3">
                    <span className="font-mono text-xs font-bold text-white bg-gradient-to-br from-teal-500 to-blue-600 rounded-md px-2 py-0.5 mt-0.5 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/safety-tips"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-purple-700 hover:text-cyan-700 transition-colors"
              >
                Read full safety guide
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-2xl overflow-hidden border border-blue-200/80 shadow-lg aspect-[4/3] max-h-64">
              <img
                src={CAMPUS_IMAGE}
                alt="University graduates reviewing job safety checklists together in a career center"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Recently Reviewed Reports */}
      <section className="relative py-20 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/src/assets/images/bg_my_reports_1798816164049.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-sky-50/84 via-blue-50/78 to-teal-50/82 backdrop-blur-[2px]"
          aria-hidden="true"
        />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-blue-800 to-teal-700 bg-clip-text text-transparent">
                Recently Reviewed Reports
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Sanitized summaries published after administrator review. Reporter personal details are never shown publicly.
              </p>
            </div>
            <Link
              to="/check-company"
              className="btn-gradient-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
            >
              Search all companies
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="glass-white rounded-2xl overflow-hidden">
            {loadingReports ? (
              <div className="p-8 space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-blue-100/60 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : recentReports.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-slate-600">No reviewed reports are published yet.</p>
                <Link
                  to="/report-scam"
                  className="btn-gradient-orange mt-4 inline-flex items-center px-5 py-2.5 text-sm font-semibold text-white rounded-xl"
                >
                  Submit First Report
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-xs font-semibold text-cyan-100">
                      <th className="py-3.5 px-5">Report ID</th>
                      <th className="py-3.5 px-5">Company &amp; Role</th>
                      <th className="py-3.5 px-5">Source</th>
                      <th className="py-3.5 px-5 text-right">Fee Requested</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Reviewed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-100 text-sm">
                    {recentReports.map((report) => (
                      <tr key={report.id} className="hover:bg-blue-50/70 transition-colors">
                        <td className="py-4 px-5 font-mono text-xs text-indigo-700 font-medium tabular-nums whitespace-nowrap">
                          {report.report_id}
                        </td>
                        <td className="py-4 px-5">
                          <div className="font-bold text-[#0b1638]">{report.company_name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {report.job_role}
                            {report.is_sample && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span>Sample record</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-5 text-slate-700 whitespace-nowrap">
                          {report.offer_source}
                        </td>
                        <td className="py-4 px-5 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                          {report.payment_requested ? formatCurrency(report.payment_amount) : 'None'}
                        </td>
                        <td className="py-4 px-5">
                          <StatusIndicator status={report.status} />
                        </td>
                        <td className="py-4 px-5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatDate(report.updated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
