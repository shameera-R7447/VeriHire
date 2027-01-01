import { Link } from 'react-router-dom';
import {
  Globe,
  ExternalLink,
  Briefcase,
  MapPin,
  Calendar,
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  CheckCircle2,
  Flag,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { safeExternalHref } from '../services/api';
import type { CompanyWebLookup, WebPresenceAssessment } from '../types';

const ASSESSMENT_STYLES: Record<
  WebPresenceAssessment,
  {
    label: string;
    badgeClass: string;
    cardClass: string;
    accentStripe: string;
    noteBoxClass: string;
    Icon: typeof ShieldCheck;
  }
> = {
  established: {
    label: 'Verified Official Presence Found',
    badgeClass: 'bg-emerald-100/95 text-emerald-800 border-emerald-300',
    cardClass:
      'bg-gradient-to-br from-white via-sky-50/60 to-emerald-50/65 border-emerald-200/90 shadow-[0_18px_45px_-18px_rgba(16,185,129,0.28)]',
    accentStripe: 'bg-gradient-to-r from-cyan-500 via-blue-600 to-emerald-500',
    noteBoxClass: 'bg-emerald-50/80 border-emerald-200/90 text-emerald-950',
    Icon: ShieldCheck,
  },
  limited: {
    label: 'Limited Web Info — Verify Carefully',
    badgeClass: 'bg-orange-100/95 text-orange-800 border-orange-300',
    cardClass:
      'bg-gradient-to-br from-white via-orange-50/45 to-amber-50/65 border-orange-200/90 shadow-[0_18px_45px_-18px_rgba(249,115,22,0.24)]',
    accentStripe: 'bg-gradient-to-r from-blue-500 via-orange-500 to-amber-500',
    noteBoxClass: 'bg-orange-50/85 border-orange-200/90 text-orange-950',
    Icon: AlertTriangle,
  },
  warning_signals: {
    label: 'Public Scam Warnings Found',
    badgeClass: 'bg-red-100/95 text-red-800 border-red-300',
    cardClass:
      'bg-gradient-to-br from-white via-red-50/50 to-rose-50/70 border-red-200/90 shadow-[0_18px_45px_-18px_rgba(239,68,68,0.28)]',
    accentStripe: 'bg-gradient-to-r from-red-600 via-rose-500 to-orange-500',
    noteBoxClass: 'bg-red-50/85 border-red-200/90 text-red-950',
    Icon: AlertTriangle,
  },
  not_found: {
    label: 'Not Found in Web Records',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    cardClass:
      'bg-gradient-to-br from-white via-slate-50/70 to-indigo-50/55 border-slate-200/90 shadow-[0_18px_45px_-18px_rgba(59,130,246,0.18)]',
    accentStripe: 'bg-gradient-to-r from-blue-600 via-indigo-500 to-slate-400',
    noteBoxClass: 'bg-slate-100/85 border-slate-200 text-slate-800',
    Icon: HelpCircle,
  },
};

interface WebVerificationCardProps {
  query: string;
  loading: boolean;
  error: string;
  lookup: CompanyWebLookup | null;
  onRetry: () => void;
}

export function WebVerificationCard({
  query,
  loading,
  error,
  lookup,
  onRetry,
}: WebVerificationCardProps) {
  if (!query) return null;

  if (loading) {
    return (
      <section className="glass-white rounded-3xl p-7 border border-blue-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 text-white flex items-center justify-center shrink-0">
            <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#0b1638]">
              Searching Google for &ldquo;{query}&rdquo;...
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Checking official websites, careers portals, company details, and any public recruitment safety advisories.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="glass-white rounded-3xl p-6 sm:p-7 border border-orange-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[#0b1638] flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-600" aria-hidden="true" />
            Live Google Web Verification
          </h2>
          <p className="text-sm text-slate-700">{error}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Try Again
          </button>
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(`${query} official website careers`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gradient-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            Open Google Search
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
          <Link
            to={`/report-scam?company=${encodeURIComponent(query)}`}
            className="btn-gradient-orange inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            Report This Company
          </Link>
        </div>
      </section>
    );
  }

  if (!lookup) return null;

  const style = ASSESSMENT_STYLES[lookup.webPresenceAssessment] || ASSESSMENT_STYLES.limited;
  const StatusIcon = style.Icon;
  const officialHref = safeExternalHref(lookup.officialWebsite);
  const careersHref = safeExternalHref(lookup.careersUrl);

  return (
    <section className={`rounded-3xl border backdrop-blur-md overflow-hidden ${style.cardClass}`}>
      <div className={`h-1.5 w-full ${style.accentStripe}`} aria-hidden="true" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[11px] font-bold tracking-wide">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                Live Google Web Verification
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold whitespace-nowrap ${style.badgeClass}`}
              >
                <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {style.label}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0b1638] break-words">
              {lookup.officialName}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-700">
              {lookup.industry && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Briefcase className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                  {lookup.industry}
                </span>
              )}
              {lookup.headquarters && (
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <MapPin className="w-4 h-4 text-purple-600 shrink-0" aria-hidden="true" />
                  {lookup.headquarters}
                </span>
              )}
              {lookup.founded && (
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Calendar className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                  Founded {lookup.founded}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {officialHref && (
              <a
                href={officialHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gradient-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
              >
                <Globe className="w-4 h-4" aria-hidden="true" />
                Official Website
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
            <Link
              to={`/report-scam?company=${encodeURIComponent(lookup.officialName || query)}`}
              className="btn-gradient-orange inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              Report Scam Offer
            </Link>
          </div>
        </div>

        {/* Website & Careers Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-2xl bg-white/85 border border-indigo-100 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
              Official Website Found
            </p>
            {officialHref ? (
              <a
                href={officialHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-purple-700 hover:underline break-all"
              >
                {lookup.officialWebsite}
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <p className="text-sm font-medium text-slate-600">
                No verified official website found in search results.
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-white/85 border border-indigo-100 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
              Official Careers Portal
            </p>
            {careersHref ? (
              <a
                href={careersHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-blue-700 hover:underline break-all"
              >
                {lookup.careersUrl}
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <p className="text-sm font-medium text-slate-600">
                Official careers portal URL not separately confirmed.
              </p>
            )}
          </div>
        </div>

        {/* Overview & Safety Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {lookup.overview && (
            <div className="rounded-2xl bg-white/85 border border-slate-200/80 p-5 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-blue-800">
                Company Overview
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">{lookup.overview}</p>
            </div>
          )}

          {lookup.recruitmentSafetyNotes && (
            <div className={`rounded-2xl border p-5 space-y-1.5 ${style.noteBoxClass}`}>
              <h3 className="text-xs font-bold uppercase tracking-wide">
                Recruitment Safety Notes
              </h3>
              <p className="text-sm leading-relaxed">{lookup.recruitmentSafetyNotes}</p>
            </div>
          )}
        </div>

        {/* Verification Checklist */}
        {lookup.verificationChecklist.length > 0 && (
          <div className="rounded-2xl bg-white/85 border border-indigo-100 p-5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#0b1638] mb-3">
              Before You Trust Any Job Offer
            </h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {lookup.verificationChecklist.map((step) => (
                <li key={step} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Grounded Google Search Citation Sources */}
        {lookup.sources.length > 0 && (
          <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Google Search Sources
            </h3>
            <div className="flex flex-wrap gap-2">
              {lookup.sources.map((src) => {
                const href = safeExternalHref(src.url);
                if (!href) return null;
                return (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-200/80 text-xs font-semibold text-blue-700 hover:bg-blue-50 hover:border-blue-300 transition-colors max-w-full"
                  >
                    <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[220px]">{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate-500 leading-relaxed">
          External Google web information is provided to help you cross-check official websites and public advisories. It is kept separate from VeriHire&apos;s administrator-controlled verification status above—only VeriHire admins can change a company&apos;s database status.
        </p>
      </div>
    </section>
  );
}
