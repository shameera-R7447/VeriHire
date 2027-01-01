import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, UserPlus, ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';

const REGISTER_BG = '/src/assets/images/bg_register_verify_1798683861881.jpg';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const digits = form.mobile.replace(/\D/g, '');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!emailRegex.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (digits.length < 10 || digits.length > 15) {
      setError('Please enter a valid mobile number (10 to 15 digits).');
      return;
    }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post<{ token: string; user: User; message: string }>(
        '/auth/register',
        form
      );
      setSession(data.token, data.user);
      showToast('success', 'Your VeriHire account has been created.');
      navigate('/dashboard');
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to register your account.');
      setError(msg);
      showToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex-1 flex items-center justify-center py-14 px-5 overflow-hidden bg-gradient-to-br from-[#08203d] via-[#1b2f7a] to-[#4c1d95]">
      <div
        className="pointer-events-none absolute top-0 right-10 w-80 h-80 rounded-full bg-teal-400/25 blur-3xl animate-glow-soft"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 left-10 w-80 h-80 rounded-full bg-orange-400/15 blur-3xl animate-glow-soft"
        aria-hidden="true"
      />

      <div className="relative max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-[0_30px_80px_-20px_rgba(6,13,36,0.75)] border border-white/20">
        {/* Form Card */}
        <div className="lg:col-span-7 bg-white/95 backdrop-blur-lg p-8 sm:p-10 order-2 lg:order-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-teal-700 to-purple-700 bg-clip-text text-transparent">
            Create Job Seeker Account
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Register to report suspicious job offers, upload evidence, and track administrator review status.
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Full Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Priya Sharma"
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-purple-400/30 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label htmlFor="mobile" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Mobile Number
                </label>
                <input
                  id="mobile"
                  name="mobile"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-purple-400/30 focus:outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-purple-400/30 focus:outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Min 8 chars, letters & numbers"
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-purple-400/30 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-purple-400/30 focus:outline-none transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-gradient-primary mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-xl disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              Create Account
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600 text-center">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-purple-700 hover:text-cyan-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        {/* Recruitment Verification Artwork Panel */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 text-white overflow-hidden order-1 lg:order-2">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${REGISTER_BG}')` }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#08153d]/90 via-[#15317a]/45 to-[#3d1770]/50"
            aria-hidden="true"
          />
          <div className="relative flex justify-end">
            <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-md border border-teal-300/35 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-cyan-200" aria-hidden="true" />
            </div>
          </div>
          <div className="relative space-y-2.5">
            <h2 className="text-2xl font-extrabold leading-tight">
              Help Build a Safer Hiring Ecosystem
            </h2>
            <p className="text-sm text-cyan-100/90 leading-relaxed">
              Your reports help protect fellow students and job seekers from advance-fee traps and fake recruiters.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
