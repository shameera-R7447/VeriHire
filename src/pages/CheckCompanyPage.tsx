import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Loader2,
  ArrowRight,
  Flag,
  Info,
  Building2,
  Globe,
  ExternalLink,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Wallet,
  FileCheck2,
  X,
  Sparkles,
  Briefcase,
  Calendar,
  Mail,
} from 'lucide-react';
import { api, formatDate, getErrorMessage, safeExternalHref } from '../services/api';
import { StatusIndicator } from '../components/StatusIndicator';
import { WebVerificationCard } from '../components/WebVerificationCard';
import type { Company, CompanyStatus, CompanyWebLookup } from '../types';

const CHECK_BG = '/src/assets/images/bg_check_company_1798683858790.jpg';

function getCompanyVisual(company: Company) {
  if (company.verification_status === 'verified') {
    return {
      card: 'bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/90 border-emerald-200 hover:border-emerald-400 shadow-[0_14px_38px_-16px_rgba(16,185,129,0.28)]',
      accentStripe: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400',
      iconBox: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm',
      bar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
      width: '90%',
      meterLabel: 'Verified Identity',
      meterTone: 'text-emerald-700',
      noteBg: 'bg-emerald-50/70 border-emerald-200/80',
    };
  }
  if (company.verification_status === 'reported') {
    return {
      card: 'bg-gradient-to-br from-red-50/95 via-white to-rose-50/90 border-red-200 hover:border-red-400 shadow-[0_14px_38px_-16px_rgba(239,68,68,0.26)]',
      accentStripe: 'bg-gradient-to-r from-red-600 via-rose-500 to-red-400',
      iconBox: 'bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-sm',
      bar: 'bg-gradient-to-r from-red-500 to-rose-500',
      width: '26%',
      meterLabel: 'Reported — Active Risk Complaints',
      meterTone: 'text-red-700',
      noteBg: 'bg-red-50/70 border-red-200/80',
    };
  }
  return {
    card: 'bg-gradient-to-br from-orange-50/95 via-white to-amber-50/90 border-orange-200 hover:border-orange-400 shadow-[0_14px_38px_-16px_rgba(249,115,22,0.24)]',
    accentStripe: 'bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400',
    iconBox: 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm',
    bar: 'bg-gradient-to-r from-orange-500 to-amber-500',
    width: '56%',
    meterLabel: 'Under Review — Pending Verification',
    meterTone: 'text-orange-700',
    noteBg: 'bg-orange-50/70 border-orange-200/80',
  };
}

export function CheckCompanyPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<'all' | CompanyStatus>('all');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [unmatchedStats, setUnmatchedStats] = useState<{
    total_complaints: number;
    payment_complaints: number;
    reviewed_reports: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [webLookup, setWebLookup] = useState<CompanyWebLookup | null>(null);
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState('');
  const webSeqRef = useRef(0);

  const runWebLookup = useCallback(async (searchTerm: string) => {
    const trimmed = searchTerm.trim();
    const seq = ++webSeqRef.current;

    if (trimmed.length < 2) {
      setWebLookup(null);
      setWebError('');
      setWebLoading(false);
      return;
    }

    setWebLoading(true);
    setWebError('');
    setWebLookup(null);

    try {
      const { data } = await api.get<{ query: string; lookup: CompanyWebLookup }>(
        '/companies/web-lookup',
        { params: { name: trimmed }, timeout: 45000 }
      );
      if (seq !== webSeqRef.current) return;
      setWebLookup(data.lookup);
    } catch (err) {
      if (seq !== webSeqRef.current) return;
      setWebError(
        getErrorMessage(err, 'Unable to fetch live Google web verification details right now.')
      );
    } finally {
      if (seq === webSeqRef.current) {
        setWebLoading(false);
      }
    }
  }, []);

  const runSearch = useCallback(
    async (searchTerm: string, triggerWeb = false) => {
      const trimmed = searchTerm.trim();
      setLoading(true);
      setError('');

      if (triggerWeb && trimmed.length >= 2) {
        void runWebLookup(trimmed);
      } else if (!trimmed) {
        webSeqRef.current++;
        setWebLookup(null);
        setWebError('');
        setWebLoading(false);
      }

      try {
        const { data } = await api.get<{
          query: string;
          companies: Company[];
          unmatchedReportStats: {
            total_complaints: number;
            payment_complaints: number;
            reviewed_reports: number;
          } | null;
        }>('/companies/search', {
          params: { name: trimmed },
        });
        setCompanies(data.companies);
        setUnmatchedStats(data.unmatchedReportStats);
        setActiveQuery(trimmed);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to search company records.'));
        setCompanies([]);
      } finally {
        setLoading(false);
      }
    },
    [runWebLookup]
  );

  useEffect(() => {
    void runSearch(initialQuery, initialQuery.trim().length >= 2);
  }, [initialQuery, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
    void runSearch(trimmed, trimmed.length >= 2);
  };

  const handleClearSearch = () => {
    setQuery('');
    setSearchParams({});
    void runSearch('', false);
  };

  const filteredCompanies =
    statusFilter === 'all'
      ? companies
      : companies.filter((c) => c.verification_status === statusFilter);

  const countByStatus = {
    all: companies.length,
    verified: companies.filter((c) => c.verification_status === 'verified').length,
    under_review: companies.filter((c) => c.verification_status === 'under_review').length,
    reported: companies.filter((c) => c.verification_status === 'reported').length,
  };

  return (
    <div className="relative flex-1 pb-20 overflow-hidden">
      {/* Light Blue & Purple Tech Background Image (preserved) */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url('${CHECK_BG}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-sky-100/82 via-blue-100/72 to-purple-100/80 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-12 space-y-8">
        {/* Stylish White Glass Smart Search Card */}
        <section className="glass-white rounded-3xl p-7 sm:p-10 border border-white/80">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-100 to-purple-100 border border-indigo-200/80 text-xs font-bold text-indigo-800">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                Smart Company Verification Search
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-blue-700 to-purple-700 bg-clip-text text-transparent">
                Check Company Before Applying
              </h1>
              <p className="text-base text-slate-700 leading-relaxed">
                Search any employer or consultancy by full name, partial name, uppercase or lowercase text, or abbreviation to check verification status, complaints, and payment reports.
              </p>
            </div>

            <div className="hidden lg:flex items-center gap-3 shrink-0">
              <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 px-4 py-3 text-center">
                <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white mx-auto flex items-center justify-center mb-1">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </div>
                <p className="text-xs font-bold text-emerald-800">Verified</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-200 px-4 py-3 text-center">
                <div className="w-8 h-8 rounded-lg bg-orange-500 text-white mx-auto flex items-center justify-center mb-1">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <p className="text-xs font-bold text-orange-800">Under Review</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 px-4 py-3 text-center">
                <div className="w-8 h-8 rounded-lg bg-red-500 text-white mx-auto flex items-center justify-center mb-1">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
                <p className="text-xs font-bold text-red-800">Reported</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 max-w-3xl">
            <div className="flex flex-col sm:flex-row gap-3 p-2 rounded-2xl bg-white/90 border border-indigo-200/90 shadow-[0_12px_32px_-12px_rgba(37,99,235,0.28)]">
              <div className="relative flex-1 flex items-center">
                <Search
                  className="w-5 h-5 text-blue-600 absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter any company name, partial name, or abbreviation..."
                  aria-label="Company name"
                  className="w-full rounded-xl bg-transparent text-slate-900 placeholder:text-slate-400 pl-11 pr-9 py-3 text-sm focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Clear search"
                    className="absolute right-2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-gradient-primary inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-white rounded-xl whitespace-nowrap shrink-0 disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                {loading ? 'Searching...' : 'Search Company'}
              </button>
            </div>
          </form>

          <p className="mt-3.5 text-xs text-slate-600">
            Searches both VeriHire&apos;s database (verified records &amp; scam reports) and live Google web sources for official websites, careers links, and company details.
          </p>
        </section>

        {/* Live Google Web Verification Result */}
        {activeQuery.length >= 2 || webLoading ? (
          <WebVerificationCard
            query={webLoading ? query.trim() || activeQuery : activeQuery}
            loading={webLoading}
            error={webError}
            lookup={webLookup}
            onRetry={() => void runWebLookup(activeQuery || query.trim())}
          />
        ) : null}

        {/* Verification Disclaimer Notice */}
        <div className="glass-white rounded-2xl px-5 py-4 flex items-start gap-3 text-sm text-slate-700 border border-indigo-200/60">
          <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-[#0b1638]">Important:</strong> Predefined demonstration verification records are clearly labeled. A{' '}
            <strong className="font-semibold text-emerald-700">Verified</strong> company identity does not guarantee that every job offer or recruiter claiming to represent that company is genuine—always confirm official email domains and never pay recruitment fees.
          </p>
        </div>

        {/* Status Filter Tabs & Result Count */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            className="glass-white inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl"
            role="tablist"
            aria-label="Filter by status"
          >
            {(
              [
                { value: 'all', label: 'All Records', activeClass: 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm' },
                { value: 'verified', label: 'Verified', activeClass: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm' },
                { value: 'under_review', label: 'Under Review', activeClass: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm' },
                { value: 'reported', label: 'Reported', activeClass: 'bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-sm' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                  statusFilter === tab.value
                    ? tab.activeClass
                    : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/80'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    statusFilter === tab.value ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {countByStatus[tab.value]}
                </span>
              </button>
            ))}
          </div>

          <p className="text-sm font-semibold text-[#0b1638] tabular-nums bg-white/80 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/90 shadow-sm">
            {loading
              ? 'Loading database records...'
              : `${filteredCompanies.length} matching ${filteredCompanies.length === 1 ? 'company' : 'companies'}${
                  activeQuery ? ` for "${activeQuery}"` : ''
                }`}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50/95 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="glass-white rounded-3xl p-14 flex items-center justify-center gap-2.5 text-sm font-medium text-slate-700">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            Searching live company records...
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="glass-white rounded-3xl p-10 sm:p-12 text-center max-w-2xl mx-auto border border-indigo-200/70">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 border border-indigo-200 flex items-center justify-center mx-auto mb-4 text-blue-700">
              <Building2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#0b1638]">
              No company record found.
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto">
              We don&apos;t currently have verification information for this company. You can report a suspicious job offer.
            </p>
            {unmatchedStats && (
              <p className="mt-4 text-sm font-semibold text-orange-800 bg-orange-50 border border-orange-200 rounded-xl px-4 py-2.5 inline-block tabular-nums">
                Note: {unmatchedStats.total_complaints} unlinked user{' '}
                {unmatchedStats.total_complaints === 1 ? 'complaint mentions' : 'complaints mention'} this name (
                {unmatchedStats.payment_complaints} involving payment requests).
              </p>
            )}
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to={`/report-scam${activeQuery ? `?company=${encodeURIComponent(activeQuery)}` : ''}`}
                className="btn-gradient-orange inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl"
              >
                <Flag className="w-4 h-4" aria-hidden="true" />
                Report This Company
              </Link>
              {(activeQuery || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    handleClearSearch();
                  }}
                  className="px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Clear Search
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {filteredCompanies.map((company) => {
              const vis = getCompanyVisual(company);
              const websiteHref = safeExternalHref(company.website);

              return (
                <article
                  key={company.id}
                  className={`card-hover-lift rounded-3xl border backdrop-blur-md overflow-hidden ${vis.card}`}
                >
                  <div className={`h-1.5 w-full ${vis.accentStripe}`} aria-hidden="true" />

                  <div className="p-6 sm:p-7 space-y-5">
                    {/* Header Row: Icon + Name + Status Badge + Actions */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${vis.iconBox}`}>
                          <Building2 className="w-6 h-6" aria-hidden="true" />
                        </div>

                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b1638] break-words">
                              {company.company_name}
                            </h2>
                            <StatusIndicator status={company.verification_status} />
                            {company.is_sample && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-100/90 text-indigo-800 border border-indigo-200 text-[11px] font-semibold">
                                Sample demo record
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-700">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <FileCheck2 className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                              {company.industry || 'Industry pending review'}
                            </span>
                            {company.location && (
                              <span className="inline-flex items-center gap-1.5 text-slate-600">
                                <MapPin className="w-4 h-4 text-purple-600 shrink-0" aria-hidden="true" />
                                {company.location}
                              </span>
                            )}
                            {company.founded_year && (
                              <span className="inline-flex items-center gap-1.5 text-slate-600 tabular-nums">
                                <Calendar className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                                Founded {company.founded_year}
                              </span>
                            )}
                            {company.official_email_domain && (
                              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold font-mono text-xs bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                {company.official_email_domain}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                            {websiteHref ? (
                              <a
                                href={websiteHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-purple-700 hover:underline break-all"
                              >
                                <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                                {company.website}
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-slate-500">
                                <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                                Official website not listed
                              </span>
                            )}
                            {(() => {
                              const careersHref = safeExternalHref(company.careers_url);
                              if (!careersHref) return null;
                              return (
                                <a
                                  href={careersHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:text-blue-700 hover:underline break-all"
                                >
                                  <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  Official Careers Portal
                                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </a>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <Link
                          to={`/companies/${company.id}`}
                          className="btn-gradient-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap"
                        >
                          View Details
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/report-scam?company=${encodeURIComponent(company.company_name)}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-red-700 bg-white border border-red-200 rounded-xl hover:bg-red-50 hover:border-red-300 transition-colors whitespace-nowrap"
                        >
                          <Flag className="w-4 h-4" aria-hidden="true" />
                          Report This Company
                        </Link>
                      </div>
                    </div>

                    {/* Verification Information Box */}
                    <div className={`rounded-2xl border p-4 text-sm space-y-2.5 ${vis.noteBg}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`text-xs font-bold uppercase tracking-wide ${vis.meterTone}`}>
                          Verification Information
                        </span>
                        <span className="text-xs font-medium text-slate-600 tabular-nums">
                          {company.verification_date
                            ? `Reviewed ${formatDate(company.verification_date)}`
                            : 'Awaiting administrator review'}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {company.verification_notes ||
                          'No administrator verification notes have been added yet. Only administrators can update company verification status.'}
                      </p>
                      {company.fraud_advisory && (
                        <div className="pt-2 border-t border-slate-900/10">
                          <p className="text-xs font-bold text-[#0b1638] mb-0.5">
                            Official Recruitment Fraud Advisory
                          </p>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {company.fraud_advisory}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Bottom Metrics + Status Indicator Bar */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-1">
                      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                        <div className="rounded-xl bg-white/85 border border-slate-200/80 px-4 py-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500">Total Complaints</p>
                            <p className="text-lg font-extrabold text-[#0b1638] font-mono leading-tight">
                              {company.total_complaints}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl bg-white/85 border border-slate-200/80 px-4 py-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
                            <Wallet className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500">Payment-Related</p>
                            <p className="text-lg font-extrabold text-[#0b1638] font-mono leading-tight">
                              {company.payment_complaints}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl bg-white/85 border border-slate-200/80 px-4 py-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500">Admin-Reviewed</p>
                            <p className="text-lg font-extrabold text-[#0b1638] font-mono leading-tight">
                              {company.reviewed_reports}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-5">
                        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                          <span className={vis.meterTone}>{vis.meterLabel}</span>
                          <span className="text-slate-500 capitalize">
                            {company.verification_status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${vis.bar}`}
                            style={{ width: vis.width }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
