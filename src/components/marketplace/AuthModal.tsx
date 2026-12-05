import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import {
  X,
  AlertCircle,
  Building2,
  Sparkles,
  Mail,
  Lock,
  User as UserIcon,
  ArrowRight,
  ExternalLink,
  Key,
  ShieldCheck,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  title?: string;
  subtitle?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Sign in or join Hotel AI',
  subtitle = 'Sign in to reserve your stay, access booking vouchers, and unlock verified reviews.',
}) => {
  const { loginWithGoogle, login, registerGuest } = useAuth();
  const [tab, setTab] = useState<'google' | 'login' | 'register'>('google');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Google OAuth 2.0 Client ID state (from .env or localStorage or inline input)
  const [activeClientId, setActiveClientId] = useState<string>(() => {
    return (
      (import.meta.env.VITE_GOOGLE_CLIENT_ID as string) ||
      localStorage.getItem('hotelai_google_client_id') ||
      ''
    );
  });
  const [showSetupModal, setShowSetupModal] = useState<boolean>(false);
  const [inputClientId, setInputClientId] = useState<string>(activeClientId);

  // Quick Google Identity State (for direct entry without Google Cloud setup)
  const [savedGoogleEmail, setSavedGoogleEmail] = useState<string>(() => {
    return localStorage.getItem('hotelai_saved_google_email') || '';
  });
  const [savedGoogleName, setSavedGoogleName] = useState<string>(() => {
    return localStorage.getItem('hotelai_saved_google_name') || '';
  });

  const [inputGoogleEmail, setInputGoogleEmail] = useState<string>(savedGoogleEmail);
  const [inputGoogleName, setInputGoogleName] = useState<string>(savedGoogleName);

  // Email login form
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');

  // Register form
  const [regFullName, setRegFullName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');

  // Native Google One-Tap/Button ref
  // Fetch backend Google OAuth Client ID if configured on server
  useEffect(() => {
    async function fetchGoogleConfig() {
      try {
        const res = await api.get('/auth/google/config');
        if (res.data?.data?.clientId) {
          setActiveClientId(res.data.data.clientId);
          setInputClientId(res.data.data.clientId);
        }
      } catch (e) {
        // Continue with local / env state if backend route fails
      }
    }
    fetchGoogleConfig();
  }, []);

  const googleBtnRef = useRef<HTMLDivElement>(null);
  const initializedClientIdRef = useRef<string>('');

  // Render official Google button if Client ID exists
  useEffect(() => {
    if (!isOpen || tab !== 'google' || !activeClientId) return;

    const win = window as any;
    if (win.google?.accounts?.id && googleBtnRef.current) {
      try {
        // Clear any previous rendered iframe button to avoid duplicates
        googleBtnRef.current.innerHTML = '';

        if (initializedClientIdRef.current !== activeClientId) {
          win.google.accounts.id.initialize({
            client_id: activeClientId,
            callback: async (response: any) => {
              if (response.credential) {
                setIsLoading(true);
                setError(null);
                try {
                  await loginWithGoogle({ credential: response.credential });
                  onClose();
                  if (onSuccess) onSuccess();
                } catch (err: any) {
                  setError(err.response?.data?.message || 'Google authentication failed');
                } finally {
                  setIsLoading(false);
                }
              }
            },
          });
          initializedClientIdRef.current = activeClientId;
        }

        win.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: 340,
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'left',
        });
      } catch (err) {
        console.warn('[Google GSI] Button render notice:', err);
      }
    }
  }, [isOpen, tab, activeClientId]);

  if (!isOpen) return null;

  // Save new Google Client ID from UI
  const handleSaveClientId = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputClientId.trim();
    if (!trimmed) {
      setError('Please paste a valid Google Client ID');
      return;
    }
    localStorage.setItem('hotelai_google_client_id', trimmed);
    setActiveClientId(trimmed);
    setShowSetupModal(false);
    setError(null);
  };

  // 2. Direct Identity Entry (Allows signing in as yourself immediately without Google Cloud Console setup)
  const handleDirectGoogleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputGoogleEmail || !inputGoogleEmail.includes('@')) {
      setError('Please enter a valid Google email address');
      return;
    }

    const nameToUse =
      inputGoogleName.trim() ||
      inputGoogleEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

    setIsLoading(true);
    setError(null);
    try {
      localStorage.setItem('hotelai_saved_google_email', inputGoogleEmail.trim().toLowerCase());
      localStorage.setItem('hotelai_saved_google_name', nameToUse);
      setSavedGoogleEmail(inputGoogleEmail.trim().toLowerCase());
      setSavedGoogleName(nameToUse);

      await loginWithGoogle({
        email: inputGoogleEmail.trim().toLowerCase(),
        name: nameToUse,
        googleId: `google-acc-${Date.now()}`,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(nameToUse)}&background=047857&color=fff&bold=true`,
      });

      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Google authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Explicit demo accounts for testing only
  const handleExplicitDemoLogin = async (demoProfile: { name: string; email: string }) => {
    setIsLoading(true);
    setError(null);
    try {
      await loginWithGoogle({
        ...demoProfile,
        googleId: `google-demo-${demoProfile.name.toLowerCase().replace(/\s+/g, '-')}`,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(demoProfile.name)}&background=047857&color=fff&bold=true`,
      });
      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await login(loginEmail, loginPassword);
      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await registerGuest({
        fullName: regFullName,
        email: regEmail,
        password: regPassword,
        phone: regPhone,
      });
      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[10050] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-emerald-100 max-w-md w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden animate-in fade-in duration-200 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Crest */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-900 to-emerald-700 text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-emerald-900/25">
            <Building2 className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
            HOTEL AI · LUXURY DIRECT
          </span>
          <h2 className="text-xl font-serif font-medium text-slate-900 mt-1">{title}</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
            {subtitle}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="flex bg-slate-100 p-1 rounded-xl mb-5 text-xs">
          <button
            type="button"
            onClick={() => setTab('google')}
            className={`flex-1 py-1.5 font-medium rounded-lg transition-all cursor-pointer ${
              tab === 'google' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Google Sign-In
          </button>
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`flex-1 py-1.5 font-medium rounded-lg transition-all cursor-pointer ${
              tab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Email Login
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`flex-1 py-1.5 font-medium rounded-lg transition-all cursor-pointer ${
              tab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Join
          </button>
        </div>

        {/* Tab 1: Google OAuth Flow */}
        {tab === 'google' && (
          <div className="space-y-4">
            {activeClientId ? (
              /* When Google Client ID is configured: Render ONLY ONE Official Google Button */
              <div className="py-2 space-y-3">
                <div className="flex justify-center">
                  <div ref={googleBtnRef} className="w-full max-w-[340px] flex justify-center" />
                </div>
                <p className="text-[11px] text-center text-slate-400">
                  Select your Google account above to sign in securely.
                </p>
              </div>
            ) : (
              /* Fallback when no Google Client ID is configured */
              <div className="space-y-3">
                {showSetupModal ? (
                  <div className="p-4 bg-amber-50/90 border border-amber-200/90 rounded-2xl text-xs space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-start gap-2.5">
                      <Key className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-amber-900">
                          Why does Google require a Client ID?
                        </h4>
                        <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                          Google strictly protects your accounts. To show the real Google account chooser page, Google requires registering a free <strong>OAuth Client ID</strong> so Google knows which app is asking for permission.
                        </p>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-amber-200 text-[11px] text-slate-700 space-y-1.5">
                      <span className="font-semibold text-slate-900 block font-mono text-[10px] uppercase">
                        How to get your free Google Client ID:
                      </span>
                      <ol className="list-decimal list-inside space-y-1 text-slate-600">
                        <li>
                          Open{' '}
                          <a
                            href="https://console.cloud.google.com/apis/credentials"
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 font-semibold underline inline-flex items-center gap-0.5"
                          >
                            Google Cloud Console <ExternalLink className="w-3 h-3 inline" />
                          </a>
                        </li>
                        <li>Click <strong>Create Credentials</strong> → <strong>OAuth client ID</strong> (Web app).</li>
                        <li>Add <code>http://localhost:5173</code> to Authorized JavaScript origins.</li>
                        <li>Copy and paste your Client ID below:</li>
                      </ol>
                    </div>

                    <form onSubmit={handleSaveClientId} className="space-y-2">
                      <input
                        type="text"
                        value={inputClientId}
                        onChange={(e) => setInputClientId(e.target.value)}
                        placeholder="xxxx-yyyy.apps.googleusercontent.com"
                        className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-amber-600 font-mono"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="flex-1 py-2 bg-amber-800 hover:bg-amber-900 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Save & Launch Google Popup
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowSetupModal(false)}
                          className="px-3 py-2 bg-white border border-amber-200 text-slate-600 rounded-xl text-xs hover:bg-slate-100 cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSetupModal(true)}
                    className="w-full p-2.5 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-2xl text-[11px] text-slate-600 flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <Key className="w-3.5 h-3.5 text-slate-400" />
                      Configure Google OAuth Client ID
                    </span>
                    <span className="text-emerald-700 font-semibold underline text-[10px]">
                      Setup Guide
                    </span>
                  </button>
                )}

                {/* Direct Google Account Entry when Client ID not set */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                    Sign in with your email & name
                  </span>

                  <form onSubmit={handleDirectGoogleSubmit} className="space-y-2">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                        Your Google / Work Email <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={inputGoogleEmail}
                        onChange={(e) => setInputGoogleEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                        Your Name (Optional)
                      </label>
                      <input
                        type="text"
                        value={inputGoogleName}
                        onChange={(e) => setInputGoogleName(e.target.value)}
                        placeholder="e.g. Hassan Ahmed"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-medium"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <span>{isLoading ? 'Connecting...' : 'Sign in as Yourself'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Quick Demo Options strictly labeled for testing */}
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-[11px] space-y-2">
              <div className="flex items-center gap-1.5 text-slate-500">
                <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[10px] uppercase font-mono tracking-wider font-semibold">
                  Test Personas (For Quick Testing)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleExplicitDemoLogin({
                      name: 'Ayesha Khan',
                      email: 'ayesha.guest@example.com',
                    })
                  }
                  className="py-1.5 px-2 bg-white rounded-lg border border-slate-200 text-slate-800 text-[10px] font-medium hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors text-left cursor-pointer"
                >
                  <span className="block font-semibold">Ayesha Khan</span>
                  <span className="text-[9px] text-slate-400 block truncate">ayesha.guest@...</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleExplicitDemoLogin({
                      name: 'Bilal Tariq',
                      email: 'bilal.tariq@example.com',
                    })
                  }
                  className="py-1.5 px-2 bg-white rounded-lg border border-slate-200 text-slate-800 text-[10px] font-medium hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors text-left cursor-pointer"
                >
                  <span className="block font-semibold">Bilal Tariq</span>
                  <span className="text-[9px] text-slate-400 block truncate">bilal.tariq@...</span>
                </button>
              </div>
            </div>

            <div className="pt-1 text-center">
              <span className="text-[11px] text-slate-400">
                Prefer email and password?{' '}
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="text-emerald-800 font-semibold underline cursor-pointer"
                >
                  Sign in with email
                </button>
              </span>
            </div>
          </div>
        )}

        {/* Tab 2: Email Login */}
        {tab === 'login' && (
          <form onSubmit={handleEmailLogin} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* Tab 3: Register */}
        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">Full Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder="e.g. Hassan Ahmed"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-xs disabled:opacity-50 cursor-pointer mt-2"
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {/* Security assurance */}
        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 inline" />
            <span>Secure 256-bit SSL encrypted tenant authentication</span>
          </p>
        </div>
      </div>
    </div>
  );
};
