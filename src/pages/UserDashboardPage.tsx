import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldAlert, FileText, BookOpen, Loader2, Save } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ScamReport, User } from '../types';

const DASHBOARD_BG = '/src/assets/images/bg_user_dashboard_1798816162269.jpg';

export function UserDashboardPage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [reports, setReports] = useState<ScamReport[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setMobile(user?.mobile || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    api
      .get<{ reports: ScamReport[] }>('/reports/my-reports')
      .then((res) => {
        if (active) setReports(res.data.reports);
      })
      .catch(() => {
        if (active) setReports([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalReports = reports.length;
  const pendingReports = reports.filter((r) => r.status === 'pending').length;
  const reviewedReports = reports.filter(
    (r) => r.status === 'verified' || r.status === 'rejected'
  ).length;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put<{ user: User; message: string }>('/auth/profile', {
        name: name.trim(),
        mobile: mobile.trim(),
      });
      updateUser(data.user);
      showToast('success', data.message || 'Profile updated successfully.');
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Unable to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="relative flex-1 pb-20 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url('${DASHBOARD_BG}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-sky-100/72 via-blue-100/65 to-purple-100/72 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <section className="relative bg-gradient-to-r from-[#08153d]/92 via-blue-900/88 to-purple-900/88 text-white border-b border-cyan-300/30 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Welcome,{' '}
            <span className="bg-gradient-to-r from-cyan-300 via-sky-200 to-orange-300 bg-clip-text text-transparent">
              {user?.name}
            </span>
          </h1>
          <p className="mt-2 text-sm text-cyan-100/95">
            Check employers before applying, report suspicious job offers, and track your review history safely in one place.
          </p>
        </div>
      </section>

      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 -mt-6 space-y-10">
        {/* Colourful Summary Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 tabular-nums">
          <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-6 shadow-lg">
            <p className="text-xs font-semibold text-blue-100">Total Reports Submitted</p>
            <p className="mt-2 text-4xl font-extrabold font-mono">
              {loading ? '—' : totalReports}
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white p-6 shadow-lg">
            <p className="text-xs font-semibold text-amber-100">Pending Reports</p>
            <p className="mt-2 text-4xl font-extrabold font-mono">
              {loading ? '—' : pendingReports}
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white p-6 shadow-lg">
            <p className="text-xs font-semibold text-teal-100">Reports Reviewed</p>
            <p className="mt-2 text-4xl font-extrabold font-mono">
              {loading ? '—' : reviewedReports}
            </p>
          </div>
        </section>

        {/* 4 Pastel Navigation Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              to: '/check-company',
              title: 'Check Company Trust',
              desc: 'Search company records, verification dates, and prior complaints.',
              Icon: Search,
              bg: 'from-cyan-50 to-blue-100/90 border-cyan-200 hover:border-cyan-400',
              iconBg: 'bg-gradient-to-br from-cyan-500 to-blue-600',
              linkColor: 'text-blue-700',
            },
            {
              to: '/report-scam',
              title: 'Report Fake Job',
              desc: 'Submit a suspicious job offer with screenshots or PDFs.',
              Icon: ShieldAlert,
              bg: 'from-orange-50 to-rose-100/85 border-orange-200 hover:border-orange-400',
              iconBg: 'bg-gradient-to-br from-orange-500 to-rose-500',
              linkColor: 'text-orange-700',
            },
            {
              to: '/my-reports',
              title: 'My Reports',
              desc: 'Track review status, read admin notes, and manage pending reports.',
              Icon: FileText,
              bg: 'from-purple-50 to-indigo-100/85 border-purple-200 hover:border-purple-400',
              iconBg: 'bg-gradient-to-br from-purple-600 to-indigo-600',
              linkColor: 'text-purple-700',
            },
            {
              to: '/safety-tips',
              title: 'Safety Tips',
              desc: 'Recognize advance-fee demands and fake recruiter patterns.',
              Icon: BookOpen,
              bg: 'from-teal-50 to-emerald-100/85 border-teal-200 hover:border-teal-400',
              iconBg: 'bg-gradient-to-br from-teal-500 to-emerald-600',
              linkColor: 'text-teal-700',
            },
          ].map(({ to, title, desc, Icon, bg, iconBg, linkColor }) => (
            <Link
              key={to}
              to={to}
              className={`card-hover-lift rounded-2xl border bg-gradient-to-br p-6 shadow-sm flex flex-col justify-between gap-4 ${bg}`}
            >
              <div>
                <div className={`w-11 h-11 rounded-xl text-white flex items-center justify-center shadow-sm mb-4 ${iconBg}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-bold text-[#0b1638]">{title}</h2>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{desc}</p>
              </div>
              <span className={`text-xs font-bold ${linkColor}`}>Open</span>
            </Link>
          ))}
        </section>

        {/* Glass Profile Card */}
        <section className="glass-white rounded-3xl p-7 sm:p-8 max-w-2xl">
          <h2 className="text-xl font-extrabold text-[#0b1638]">Profile Information</h2>
          <p className="mt-1 text-sm text-slate-600">
            Update your name or contact mobile number. Your email address is used for login.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profileName" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Full Name
              </label>
              <input
                id="profileName"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-cyan-400/35 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="profileMobile" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Mobile Number
              </label>
              <input
                id="profileMobile"
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-cyan-400/35 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="btn-gradient-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl disabled:opacity-60"
              >
                {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Changes
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
