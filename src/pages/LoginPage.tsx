import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, LogIn, ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';

const LOGIN_BG = '/src/assets/images/bg_login_cyber_1798683862392.jpg';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post<{ token: string; user: User }>('/auth/login', {
        email: email.trim(),
        password,
      });
      setSession(data.token, data.user);
      showToast('success', `Welcome back, ${data.user.name}.`);
      navigate(data.user.role === 'admin' ? '/admin' : redirectTo, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email address or password.');
      setError(msg);
      showToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex-1 flex items-center justify-center py-14 px-5 overflow-hidden bg-gradient-to-br from-[#07123a] via-[#1f1e6b] to-[#581c87]">
      <div
        className="pointer-events-none absolute -top-24 left-10 w-80 h-80 rounded-full bg-cyan-400/20 blur-3xl animate-glow-soft"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-purple-500/25 blur-3xl animate-glow-soft"
        aria-hidden="true"
      />

      <div className="relative max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden shadow-[0_30px_80px_-20px_rgba(6,13,36,0.75)] border border-white/20">
        {/* Cybersecurity Artwork Panel */}
        <div className="hidden md:flex md:col-span-5 relative flex-col justify-between p-8 text-white overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${LOGIN_BG}')` }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#060e2a]/90 via-[#1b1f6d]/45 to-[#4c1d95]/55"
            aria-hidden="true"
          />
          <div className="relative w-11 h-11 rounded-xl bg-white/15 backdrop-blur-md border border-cyan-300/35 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-cyan-200" aria-hidden="true" />
          </div>
          <div className="relative space-y-2.5">
            <h2 className="text-2xl font-extrabold leading-tight">
              Verify Before You Apply
            </h2>
            <p className="text-sm text-cyan-100/90 leading-relaxed">
              Check employer trust records, submit recruitment scam reports, and track verification reviews.
            </p>
          </div>
        </div>

        {/* White Glass Login Form Card */}
        <div className="md:col-span-7 bg-white/95 backdrop-blur-lg p-8 sm:p-10">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-blue-800 to-purple-700 bg-clip-text text-transparent">
            Sign In to VeriHire
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Access your dashboard, submit recruitment scam reports, and track review updates.
          </p>

          {error && (
            <div
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-500 focus:ring-2 focus:ring-cyan-400/35 focus:outline-none transition-all"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-500 focus:ring-2 focus:ring-cyan-400/35 focus:outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-gradient-primary mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-xl disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              Login
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-indigo-100 flex flex-col gap-2 text-sm text-slate-600 text-center">
            <p>
              New to VeriHire?{' '}
              <Link to="/register" className="font-bold text-purple-700 hover:text-cyan-700 hover:underline">
                Create an account
              </Link>
            </p>
            <p className="text-xs text-slate-500">
              Are you a platform reviewer?{' '}
              <Link to="/admin/login" className="font-semibold text-blue-700 hover:underline">
                Admin sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
