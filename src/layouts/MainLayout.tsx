import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { VeriHireLogo } from '../components/VeriHireLogo';

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    showToast('info', 'You have been signed out.');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-200 pb-1 border-b-2 ${
      isActive
        ? 'text-cyan-300 border-cyan-400'
        : 'text-slate-200 border-transparent hover:text-white hover:border-violet-400/70'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block py-3 text-base font-medium border-b border-white/10 transition-colors ${
      isActive ? 'text-cyan-300' : 'text-slate-100 hover:text-cyan-200'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-slate-900">
      {/* Top Bar Contract: Zone 1 Brand wordmark — Zone 2 5 concise links — Zone 3 1 primary action */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#071130]/95 via-[#13235c]/95 to-[#2b1a63]/95 backdrop-blur-md border-b border-cyan-400/20 shadow-[0_6px_30px_-10px_rgba(37,99,235,0.45)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="shrink-0 whitespace-nowrap focus-visible:outline-2 rounded-sm">
            <VeriHireLogo variant="light" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/check-company" className={navLinkClass}>
              Check Company
            </NavLink>
            <NavLink to="/report-scam" className={navLinkClass}>
              Report Scam
            </NavLink>
            <NavLink to="/safety-tips" className={navLinkClass}>
              Safety Tips
            </NavLink>
            {!isAuthenticated ? (
              <NavLink to="/login" className={navLinkClass}>
                Login
              </NavLink>
            ) : isAdmin ? (
              <NavLink to="/admin" className={navLinkClass}>
                Admin Console
              </NavLink>
            ) : (
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
            )}
          </nav>

          <div className="hidden md:flex items-center shrink-0">
            {!isAuthenticated ? (
              <Link
                to="/register"
                className="btn-gradient-primary px-5 py-2 text-sm font-semibold text-white rounded-lg whitespace-nowrap shrink-0"
              >
                Register
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-semibold text-white rounded-lg bg-white/15 border border-white/25 hover:bg-white/25 transition-all whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 -mr-2 text-cyan-200 hover:text-white"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-gradient-to-b from-[#0b1638] to-[#21134d] border-t border-cyan-400/20 px-5 pb-5 pt-2">
            <nav aria-label="Mobile navigation">
              <NavLink to="/" end className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
                Home
              </NavLink>
              <NavLink to="/check-company" className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
                Check Company
              </NavLink>
              <NavLink to="/report-scam" className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
                Report Scam
              </NavLink>
              <NavLink to="/safety-tips" className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
                Safety Tips
              </NavLink>
              {!isAuthenticated ? (
                <>
                  <NavLink to="/login" className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
                    Login
                  </NavLink>
                  <div className="pt-4">
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="btn-gradient-primary block w-full text-center px-4 py-2.5 text-sm font-semibold text-white rounded-lg"
                    >
                      Register
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <NavLink
                    to={isAdmin ? '/admin' : '/dashboard'}
                    className={mobileLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    {isAdmin ? 'Admin Console' : 'Dashboard'}
                  </NavLink>
                  {!isAdmin && (
                    <NavLink
                      to="/my-reports"
                      className={mobileLinkClass}
                      onClick={() => setMobileOpen(false)}
                    >
                      My Reports
                    </NavLink>
                  )}
                  <div className="pt-4 flex items-center justify-between gap-3">
                    <span className="text-sm text-cyan-200 truncate">{user?.name}</span>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-4 py-2 text-sm font-semibold text-white bg-white/15 border border-white/25 rounded-lg shrink-0"
                    >
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      {/* Rich Navy / Purple / Blue Accented Footer */}
      <footer className="relative bg-gradient-to-br from-[#050b1f] via-[#0e1b47] to-[#23124d] text-slate-200 overflow-hidden">
        <div
          className="h-1 w-full bg-gradient-to-r from-cyan-400 via-blue-500 via-55% to-purple-500 to-85%"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-purple-600/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <VeriHireLogo variant="light" size="md" />
            <p className="text-sm text-cyan-100/90 max-w-sm leading-relaxed font-medium">
              Verify Before You Apply. Stay Safe from Recruitment Scams.
            </p>
            <p className="text-xs text-slate-300/85 max-w-md leading-relaxed">
              Disclaimer: User-submitted complaints represent unconfirmed reports until reviewed by an administrator.
              Absence of complaints does not guarantee a company is safe, and a verified status reflects only the
              information reviewed on the stated verification date.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white pb-2 border-b border-cyan-400/25">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/check-company" className="text-slate-300 hover:text-cyan-300 transition-colors">
                  Check Company Trust
                </Link>
              </li>
              <li>
                <Link to="/report-scam" className="text-slate-300 hover:text-cyan-300 transition-colors">
                  Report a Scam
                </Link>
              </li>
              <li>
                <Link to="/safety-tips" className="text-slate-300 hover:text-cyan-300 transition-colors">
                  Safety Tips
                </Link>
              </li>
              <li>
                <Link to="/my-reports" className="text-slate-300 hover:text-cyan-300 transition-colors">
                  Track My Reports
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white pb-2 border-b border-purple-400/30">
              Account &amp; Contact
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/register" className="text-slate-300 hover:text-orange-300 transition-colors">
                  Create Job Seeker Account
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="text-slate-300 hover:text-violet-300 transition-colors">
                  Administrator Sign In
                </Link>
              </li>
              <li className="text-slate-300/80">Support: safety-desk@verihire.example</li>
            </ul>
          </div>
        </div>

        <div className="relative border-t border-white/10 bg-[#04091a]/40">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-300/80">
            <p>© {new Date().getFullYear()} VeriHire. Built to protect students, freshers, and job seekers.</p>
            <p>Sample demonstration records are clearly labeled inside company and report views.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
