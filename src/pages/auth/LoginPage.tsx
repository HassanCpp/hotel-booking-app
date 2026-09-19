import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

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
    <div className="min-h-screen bg-[#FAFAF9] flex flex-col justify-between">
      {/* Top Brand Bar */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-stone-200 bg-white">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-stone-900 flex items-center justify-center text-stone-100 font-serif text-sm font-medium">
            H
          </div>
          <div>
            <span className="text-xs tracking-wider uppercase font-semibold text-stone-900 block">Hotel Platform</span>
            <span className="text-[10px] block text-stone-400 font-mono tracking-wider">MANAGEMENT ACCESS</span>
          </div>
        </div>
        <div className="text-[11px] text-stone-400 font-mono">
          SECURE ACCESS
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="bg-white border border-stone-200 rounded-xl p-8 shadow-xs">
            <div className="text-center mb-6">
              <span className="text-[10px] uppercase tracking-widest text-stone-400 font-mono block mb-1.5">
                Workspace Sign-In
              </span>
              <h1 className="text-2xl font-serif text-stone-900 font-normal">
                Account Authentication
              </h1>
              <p className="text-stone-500 text-xs mt-1">
                Enter your credentials to access the management portal.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-medium text-stone-600 uppercase tracking-wider font-mono mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@hotel.com"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-stone-900 text-xs focus:outline-none focus:border-stone-900 transition-colors placeholder:text-stone-400 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-stone-600 uppercase tracking-wider font-mono mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-stone-900 text-xs focus:outline-none focus:border-stone-900 transition-colors placeholder:text-stone-400 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2.5 px-4 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>

            {/* Quick Demo Logins for Fast Local Testing */}
            <div className="mt-6 pt-5 border-t border-stone-100">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block mb-2">
                Development Quick Fill
              </span>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('superadmin@hotelagent.com', 'Admin123!')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg border border-stone-200 hover:border-stone-400 hover:bg-stone-50 transition-colors flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="font-medium text-stone-800">Super Admin</span>
                  <span className="text-[10px] font-mono text-stone-400">superadmin ↵</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@heritagehotel.com', 'Heritage123!')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg border border-stone-200 hover:border-stone-400 hover:bg-stone-50 transition-colors flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="font-medium text-stone-800">Hotel A (Heritage)</span>
                  <span className="text-[10px] font-mono text-stone-400">admin@heritage ↵</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@sereneresort.com', 'Oasis123!')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg border border-stone-200 hover:border-stone-400 hover:bg-stone-50 transition-colors flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="font-medium text-stone-800">Hotel B (Serene)</span>
                  <span className="text-[10px] font-mono text-stone-400">admin@serene ↵</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-8 py-4 text-center text-[11px] text-stone-400 border-t border-stone-200 bg-white">
        Hotel Commerce & Operational Infrastructure
      </footer>
    </div>
  );
};
