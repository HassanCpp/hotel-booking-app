import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Shield } from 'lucide-react';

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
    <div className="min-h-screen bg-[#F6F9F6] flex flex-col justify-between text-slate-800">
      {/* Top Brand Bar */}
      <header className="px-8 py-4 flex items-center justify-between border-b border-emerald-100 bg-white/90 backdrop-blur-md shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-800 to-emerald-600 flex items-center justify-center text-white font-serif text-base font-bold shadow-sm shadow-emerald-800/25">
            H
          </div>
          <div>
            <span className="text-xs tracking-wider uppercase font-bold text-slate-900 block">Hotel Platform</span>
            <span className="text-[10px] block text-emerald-700 font-mono tracking-wider font-semibold">MANAGEMENT ACCESS</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 font-mono bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
          <Shield className="w-3 h-3 text-emerald-700" />
          <span>SECURE ACCESS</span>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="bg-white border border-emerald-100 rounded-2xl p-8 shadow-lg shadow-emerald-950/5">
            <div className="text-center mb-6">
              <span className="text-[10px] uppercase tracking-widest text-emerald-700 font-mono block mb-1.5 font-bold">
                Workspace Sign-In
              </span>
              <h1 className="text-2xl font-serif text-slate-900 font-normal">
                Account Authentication
              </h1>
              <p className="text-slate-500 text-xs mt-1">
                Enter your credentials to access the management portal.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider font-mono mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@hotel.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 transition-all placeholder:text-slate-400 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider font-mono mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 transition-all placeholder:text-slate-400 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-md shadow-emerald-800/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>

            {/* Quick Demo Logins for Fast Local Testing */}
            <div className="mt-6 pt-5 border-t border-emerald-50">
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold block mb-2">
                Development Quick Fill
              </span>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('superadmin@hotelagent.com', 'Admin123!')}
                  className="w-full text-left px-3 py-2 rounded-xl border border-emerald-100 hover:border-emerald-300 hover:bg-emerald-50/70 transition-all flex items-center justify-between text-xs cursor-pointer group"
                >
                  <span className="font-semibold text-slate-800 group-hover:text-emerald-800">Super Admin</span>
                  <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-medium">superadmin ↵</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@heritagehotel.com', 'Heritage123!')}
                  className="w-full text-left px-3 py-2 rounded-xl border border-emerald-100 hover:border-emerald-300 hover:bg-emerald-50/70 transition-all flex items-center justify-between text-xs cursor-pointer group"
                >
                  <span className="font-semibold text-slate-800 group-hover:text-emerald-800">Hotel A (Heritage)</span>
                  <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-medium">admin@heritage ↵</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@sereneresort.com', 'Oasis123!')}
                  className="w-full text-left px-3 py-2 rounded-xl border border-emerald-100 hover:border-emerald-300 hover:bg-emerald-50/70 transition-all flex items-center justify-between text-xs cursor-pointer group"
                >
                  <span className="font-semibold text-slate-800 group-hover:text-emerald-800">Hotel B (Serene)</span>
                  <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-medium">admin@serene ↵</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-8 py-4 text-center text-[11px] text-slate-400 border-t border-emerald-100 bg-white">
        Hotel Commerce & Operational Infrastructure
      </footer>
    </div>
  );
};
