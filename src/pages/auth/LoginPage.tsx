import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Building2, ShieldCheck, Sparkles, ArrowRight, AlertCircle } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const user = await login(email, password);
      if (user.role === 'SUPER_ADMIN') {
        navigate('/admin');
      } else if (user.role === 'HOTEL_ADMIN' || user.role === 'HOTEL_STAFF') {
        navigate('/portal');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickLogin = (testEmail: string, testPass: string) => {
    setEmail(testEmail);
    setPassword(testPass);
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col justify-between selection:bg-amber-100">
      {/* Top Brand Bar */}
      <header className="px-8 py-6 flex items-center justify-between border-b border-stone-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-stone-900 flex items-center justify-center text-stone-100 font-serif text-lg font-semibold tracking-tighter shadow-sm">
            H
          </div>
          <div>
            <span className="text-sm tracking-widest uppercase font-semibold text-stone-900">AI Hotel Agent</span>
            <span className="text-[10px] block text-stone-400 font-mono tracking-wider">ENTERPRISE PLATFORM</span>
          </div>
        </div>
        <div className="text-xs text-stone-400 font-mono flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          AUTH GATEWAY ONLINE
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="bg-white border border-stone-200/80 rounded-2xl p-8 sm:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
            <div className="text-center mb-8">
              <span className="text-[11px] uppercase tracking-[0.25em] text-stone-400 font-semibold block mb-2">
                Secured Workspace
              </span>
              <h1 className="text-3xl sm:text-4xl font-serif text-stone-900 font-normal tracking-tight">
                Welcome Back
              </h1>
              <p className="text-stone-500 text-sm mt-2 font-light">
                Sign in to manage your hotel, inventory, and AI agent.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200/60 text-rose-800 text-xs flex items-start gap-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <strong className="font-medium block">Authentication Failed</strong>
                  <span>{error}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@hotel.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900 transition-all placeholder:text-stone-400 bg-stone-50/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900 transition-all placeholder:text-stone-400 bg-stone-50/40"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Enter Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Logins for Fast Local Testing */}
            <div className="mt-8 pt-6 border-t border-stone-100">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-3.5 h-3.5 text-stone-400" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400">
                  Quick Demo Accounts
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('superadmin@hotelagent.com', 'Admin123!')}
                  className="text-left px-3 py-2 rounded-lg border border-stone-200/80 hover:border-stone-400 hover:bg-stone-50 transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                    <div>
                      <span className="font-medium text-stone-800">Super Admin</span>
                      <span className="text-[10px] text-stone-400 block">superadmin@hotelagent.com</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-stone-400 group-hover:text-stone-900 transition-colors">Fill ↵</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@heritagehotel.com', 'Heritage123!')}
                  className="text-left px-3 py-2 rounded-lg border border-stone-200/80 hover:border-stone-400 hover:bg-stone-50 transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-amber-700" />
                    <div>
                      <span className="font-medium text-stone-800">Hotel A (Heritage Lahore)</span>
                      <span className="text-[10px] text-stone-400 block">admin@heritagehotel.com</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-stone-400 group-hover:text-stone-900 transition-colors">Fill ↵</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@sereneresort.com', 'Oasis123!')}
                  className="text-left px-3 py-2 rounded-lg border border-stone-200/80 hover:border-stone-400 hover:bg-stone-50 transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-teal-700" />
                    <div>
                      <span className="font-medium text-stone-800">Hotel B (Serene Oasis)</span>
                      <span className="text-[10px] text-stone-400 block">admin@sereneresort.com</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-stone-400 group-hover:text-stone-900 transition-colors">Fill ↵</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-8 py-4 text-center text-xs text-stone-400 border-t border-stone-100 font-light">
        AI Hotel Agent © 2026 — Unified Commerce & Natural Language Intelligence
      </footer>
    </div>
  );
};
