import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Shield, Lock } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';

const LOGIN_BG = '/src/assets/images/bg_login_cyber_1798683862392.jpg';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [checking, setChecking] = useState(true);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [envManaged, setEnvManaged] = useState(false);

  const [name, setName] = useState('Platform Administrator');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get<{ adminConfigured: boolean; envManaged: boolean }>('/admin/status')
      .then((res) => {
        if (!active) return;
        setAdminConfigured(res.data.adminConfigured);
        setEnvManaged(res.data.envManaged);
      })
      .catch(() => {
        if (active) setAdminConfigured(true);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post<{ token: string; user: User }>('/admin/login', {
        email: email.trim(),
        password,
      });
      setSession(data.token, data.user);
      showToast('success', 'Signed in to the Administrator Console.');
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid administrator credentials.');
      setError(msg);
      showToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post<{ token: string; user: User; message: string }>(
        '/admin/setup',
        {
          name: name.trim(),
          email: email.trim(),
          password,
          confirmPassword,
        }
      );
      setSession(data.token, data.user);
      showToast('success', data.message || 'Administrator account created.');
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to complete administrator setup.');
      setError(msg);
      showToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="flex-1 bg-gradient-to-br from-[#07123a] via-[#1b2a78] to-[#561f8f] text-white px-5 py-24 flex items-center justify-center gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-cyan-300" />
        Checking administrator access...
      </div>
    );
  }

  const inputClass =
    'w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-cyan-400/35 focus:outline-none transition-all';

  return (
    <div className="relative flex-1 flex items-center justify-center py-14 px-5 overflow-hidden bg-gradient-to-br from-[#07123a] via-[#1f1e6b] to-[#581c87]">
      <div
        className="pointer-events-none absolute -top-24 right-10 w-80 h-80 rounded-full bg-cyan-400/20 blur-3xl animate-glow-soft"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-purple-500/25 blur-3xl animate-glow-soft"
        aria-hidden="true"
      />

      <div className="relative max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden shadow-[0_30px_80px_-20px_rgba(6,13,36,0.75)] border border-white/20">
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
          <div className="relative w-11 h-11 rounded-xl bg-white/15 backdrop-blur-md border border-cyan-300/30 flex items-center justify-center">
            <Shield className="w-6 h-6 text-cyan-200" aria-hidden="true" />
          </div>
          <div className="relative space-y-2">
            <h2 className="text-2xl font-extrabold leading-tight">
              VeriHire Admin Review Desk
            </h2>
            <p className="text-sm text-cyan-100/90 leading-relaxed">
              Audit complaints, verify employer records, and keep the community safe from hiring fraud.
            </p>
          </div>
        </div>

        <div className="md:col-span-7 glass-white p-8 sm:p-10">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b1638] via-blue-800 to-purple-700 bg-clip-text text-transparent">
            {adminConfigured ? 'Administrator Sign In' : 'First-Time Admin Setup'}
          </h1>

          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {adminConfigured
              ? envManaged
                ? 'Sign in using the administrator email and password configured in your server environment.'
                : 'Restricted console for reviewing submitted reports, inspecting evidence, and verifying company records.'
              : 'No administrator account has been claimed yet. Set your initial administrator credentials once to lock this setup form permanently.'}
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
              {error}
            </div>
          )}

          {adminConfigured ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="adminEmail" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Admin Email
                </label>
                <input
                  id="adminEmail"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="adminPassword" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Password
                </label>
                <input
                  id="adminPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-gradient-primary mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-xl disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                Sign In as Admin
              </button>
            </form>
          ) : (
            <form onSubmit={handleSetup} className="mt-6 space-y-4">
              <div>
                <label htmlFor="setupName" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Administrator Name
                </label>
                <input
                  id="setupName"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="setupEmail" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Administrator Email
                </label>
                <input
                  id="setupEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="setupPassword" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Create Admin Password
                </label>
                <input
                  id="setupPassword"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 chars (letters & numbers)"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="setupConfirm" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Confirm Admin Password
                </label>
                <input
                  id="setupConfirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-gradient-primary mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-xl disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                Claim Admin Account
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
