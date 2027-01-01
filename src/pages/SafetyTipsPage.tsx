import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowRight,
  MessageSquareWarning,
  Wallet,
  BadgeAlert,
  GraduationCap,
  GlobeLock,
  UserX,
  Smartphone,
  Landmark,
} from 'lucide-react';

const SAFETY_BG = '/src/assets/images/bg_home_cyber_1798683859933.jpg';

const SCAM_TOPICS = [
  {
    title: 'Fake job offer messages',
    description:
      'Unsolicited messages promise guaranteed placement or unusually high pay for entry-level roles without a structured interview process or formal job description.',
    warningSign: 'No real company hires solely through instant chat confirmation.',
    Icon: MessageSquareWarning,
    cardBg: 'from-emerald-50/95 via-teal-50/85 to-white border-emerald-200 hover:border-emerald-400',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
    ruleColor: 'text-emerald-800',
  },
  {
    title: 'Registration fee scams',
    description:
      'Fraudulent consultancies demand a one-time registration or application processing fee via UPI, wallet transfer, or personal bank accounts before sharing employer details.',
    warningSign: 'Legitimate employers cover their own recruitment expenses.',
    Icon: Wallet,
    cardBg: 'from-purple-50/95 via-violet-50/85 to-white border-purple-200 hover:border-purple-400',
    iconBg: 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white',
    ruleColor: 'text-purple-800',
  },
  {
    title: 'Interview fee scams',
    description:
      'Applicants are told a refundable fee is required to reserve a final-round interview slot, after which the contact stops responding or invents additional fees.',
    warningSign: 'Never pay to attend a technical or HR interview.',
    Icon: BadgeAlert,
    cardBg: 'from-sky-50/95 via-blue-50/85 to-white border-sky-200 hover:border-sky-400',
    iconBg: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white',
    ruleColor: 'text-blue-800',
  },
  {
    title: 'Training fee scams',
    description:
      'Offers arrive conditional on buying mandatory online certification courses, software licenses, or starter kits directly from the recruiter or an affiliated website.',
    warningSign: 'Check whether the course provider is independently recognized.',
    Icon: GraduationCap,
    cardBg: 'from-orange-50/95 via-amber-50/85 to-white border-orange-200 hover:border-orange-400',
    iconBg: 'bg-gradient-to-br from-orange-500 to-amber-500 text-white',
    ruleColor: 'text-orange-800',
  },
  {
    title: 'Fake recruitment websites',
    description:
      'Scammers register look-alike domains using slightly altered spelling to imitate well-known corporations and collect resumes, ID scans, and payments.',
    warningSign: 'Compare every URL character-by-character with the official company site.',
    Icon: GlobeLock,
    cardBg: 'from-yellow-50/95 via-amber-50/75 to-white border-yellow-200 hover:border-yellow-400',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white',
    ruleColor: 'text-amber-800',
  },
  {
    title: 'Fake recruiter profiles',
    description:
      'Impersonators copy real employees’ photos and job titles on social platforms, then quickly move candidates to private email accounts or messaging apps.',
    warningSign: 'Verify the recruiter’s corporate email domain before replying.',
    Icon: UserX,
    cardBg: 'from-rose-50/95 via-pink-50/80 to-white border-rose-200 hover:border-rose-400',
    iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white',
    ruleColor: 'text-rose-800',
  },
  {
    title: 'WhatsApp and Telegram job scams',
    description:
      'Task-based "part-time earning" groups pay small amounts initially to earn trust, then request larger prepaid deposits claiming higher commission tiers.',
    warningSign: 'Block unsolicited task-based job offers asking for deposits.',
    Icon: Smartphone,
    cardBg: 'from-cyan-50/95 via-sky-50/85 to-white border-cyan-200 hover:border-cyan-400',
    iconBg: 'bg-gradient-to-br from-cyan-500 to-teal-600 text-white',
    ruleColor: 'text-cyan-800',
  },
  {
    title: 'Requests for personal banking details',
    description:
      'Early-stage recruiters ask for ATM PINs, OTP codes, online banking passwords, or blank signed cheques under the pretext of salary account verification.',
    warningSign: 'Payroll details are collected only through secure onboarding after joining.',
    Icon: Landmark,
    cardBg: 'from-indigo-50/95 via-purple-50/80 to-white border-indigo-200 hover:border-indigo-400',
    iconBg: 'bg-gradient-to-br from-indigo-600 to-purple-600 text-white',
    ruleColor: 'text-indigo-800',
  },
];

const RECOMMENDATIONS = [
  {
    text: 'Never pay money simply to obtain an interview or job offer.',
    bg: 'bg-emerald-50/90 border-emerald-200',
    badge: 'bg-emerald-600',
  },
  {
    text: 'Verify the employer through independent official sources.',
    bg: 'bg-blue-50/90 border-blue-200',
    badge: 'bg-blue-600',
  },
  {
    text: 'Check the company’s official website and recruitment contact details.',
    bg: 'bg-purple-50/90 border-purple-200',
    badge: 'bg-purple-600',
  },
  {
    text: 'Be cautious of urgent payment requests and countdown deadlines.',
    bg: 'bg-orange-50/90 border-orange-200',
    badge: 'bg-orange-500',
  },
  {
    text: 'Never share OTPs, passwords, or banking credentials.',
    bg: 'bg-rose-50/90 border-rose-200',
    badge: 'bg-rose-600',
  },
  {
    text: 'Do not trust a company only because it appears in a search result.',
    bg: 'bg-cyan-50/90 border-cyan-200',
    badge: 'bg-cyan-600',
  },
];

export function SafetyTipsPage() {
  return (
    <div className="relative flex-1 pb-20 overflow-hidden">
      {/* Home Page Cybersecurity Background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url('${SAFETY_BG}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#060f2e]/90 via-[#152469]/80 to-[#4a1a7a]/78"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-12 space-y-14">
        {/* Glass Hero Header */}
        <section className="glass-white rounded-3xl p-8 sm:p-11">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-blue-700 to-purple-700 bg-clip-text text-transparent text-balance">
            Recruitment Scam Safety Guide
          </h1>
          <p className="mt-4 text-base text-slate-700 max-w-2xl leading-relaxed">
            Learn how fraudulent hiring offers operate, which warning signs appear most often, and how to independently verify any employer before sharing money or sensitive documents.
          </p>
        </section>

        {/* Core Recommendations in Soft Pastel Tiles */}
        <section className="glass-white rounded-3xl p-7 sm:p-9">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b1638]">
              Essential Safety Recommendations
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {RECOMMENDATIONS.map((item, idx) => (
              <div
                key={item.text}
                className={`card-hover-lift flex items-start gap-3.5 rounded-2xl border p-4 ${item.bg}`}
              >
                <span
                  className={`font-mono text-xs font-bold text-white rounded-lg px-2 py-1 mt-0.5 tabular-nums shrink-0 ${item.badge}`}
                >
                  0{idx + 1}
                </span>
                <p className="text-sm font-medium text-slate-800 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Detailed Scam Topics — 8 Distinct Pastel Cards */}
        <section>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-sm mb-8">
            Common Recruitment Scam Patterns
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SCAM_TOPICS.map((topic) => {
              const Icon = topic.Icon;
              return (
                <article
                  key={topic.title}
                  className={`card-hover-lift rounded-2xl border bg-gradient-to-br backdrop-blur-sm p-6 sm:p-7 shadow-sm flex flex-col justify-between ${topic.cardBg}`}
                >
                  <div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm mb-4 ${topic.iconBg}`}>
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-[#0b1638]">
                      {topic.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
                      {topic.description}
                    </p>
                  </div>
                  <p className={`mt-5 pt-4 border-t border-slate-900/10 text-xs font-bold ${topic.ruleColor}`}>
                    Key rule: {topic.warningSign}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Action Strip */}
        <section className="rounded-3xl bg-gradient-to-r from-[#0b1638] via-blue-900 to-purple-900 text-white p-8 sm:p-9 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-white/15">
          <div>
            <h2 className="text-xl font-extrabold">
              Received a suspicious offer recently?
            </h2>
            <p className="mt-1.5 text-sm text-cyan-100/90">
              Search existing company records first or submit a report to help warn other applicants.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/check-company"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-white/15 border border-white/30 rounded-xl hover:bg-white/25 transition-colors whitespace-nowrap"
            >
              Check Company
            </Link>
            <Link
              to="/report-scam"
              className="btn-gradient-orange inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
            >
              Report a Scam
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
