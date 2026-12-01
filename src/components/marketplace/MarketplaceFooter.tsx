import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import {
  Building2,
  ShieldCheck,
  Award,
  Clock,
  Sparkles,
  ArrowUpRight,
  Globe,
  Mail,
  CheckCircle2,
  Lock,
  Headphones,
  Compass,
  Heart,
  ChevronRight,
  Hotel,
  X,
} from 'lucide-react';

const TRUST_DOCS: Record<string, { title: string; body: string }> = {
  support: {
    title: '24/7 White-Glove Support',
    body: 'Every reservation is routed directly to the property front desk alongside our platform concierge. You can also ask our Marketplace AI Concierge any time for instant policy checks, reservation lookup, or cancellation assistance.',
  },
  cancellation: {
    title: 'Direct Booking Cancellation Policies',
    body: 'Cancellation windows are defined transparently by each sovereign property (typically free cancellation up to 48 hours prior to check-in). Verified guests can cancel directly from My Reservations prior to arrival.',
  },
  privacy: {
    title: 'Data Sovereignty & Privacy',
    body: 'Guest identification records, chat sessions, and reservation manifests are strictly tenant-isolated per hotel account and protected via encrypted TLS connections and role-based access controls.',
  },
  terms: {
    title: 'Terms of Direct Booking',
    body: 'Reservations created on Hotel AI connect travelers directly with participating properties with zero hidden OTA markups. Requests enter PENDING status and are confirmed directly by the property front desk.',
  },
  charter: {
    title: 'Responsible Tourism Charter',
    body: 'We partner with independent heritage havelis, alpine eco-lodges, and local hospitality operators committed to fair regional employment and sustainable cultural preservation.',
  },
};

export const MarketplaceFooter: React.FC = () => {
  const { user } = useAuth();
  const [emailInput, setEmailInput] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);
  const [activeTrustDoc, setActiveTrustDoc] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || isSubscribing) return;
    setIsSubscribing(true);
    setSubscribeError(null);
    try {
      await api.post('/marketplace/newsletter', { email: emailInput.trim() });
      setIsSubscribed(true);
      setEmailInput('');
      setTimeout(() => setIsSubscribed(false), 6000);
    } catch (err: any) {
      setSubscribeError(err.response?.data?.message || 'Unable to subscribe right now. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <footer className="mt-20 border-t border-emerald-100/80 bg-white text-slate-700 font-sans">
      {/* 1. Value Proposition Pillars Bar */}
      <div className="border-b border-emerald-100/60 bg-[#FBFDFB] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex items-start gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200/80 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 tracking-tight">100% Verified Guest Reviews</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Only travelers with confirmed checkout history can author ratings across the 6 hospitality categories.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200/80 group-hover:scale-105 transition-transform">
                <Award className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 tracking-tight">Zero Intermediary Commissions</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Book directly with sovereign properties. 100% of room revenues support the hoteliers and local staff.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200/80 group-hover:scale-105 transition-transform">
                <Clock className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 tracking-tight">Atomic Tape Chart Engine</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Live inventory locks eliminate overbooking risk. What you see on the calendar is guaranteed real-time availability.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200/80 group-hover:scale-105 transition-transform">
                <Lock className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 tracking-tight">Instant Digital Stay Voucher</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Generate instant digital confirmation passes with unique cryptographic booking references for seamless check-in.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. VIP Editorial Dispatch / Newsletter Card */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 text-white p-8 sm:p-12 shadow-2xl border border-emerald-800/40">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] font-mono tracking-widest text-emerald-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>THE CURATED CIRCLE</span>
            </div>

            <h3 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-white leading-snug">
              Receive Unlisted Suites, Secret Itineraries & Private Invitations
            </h3>

            <p className="text-xs sm:text-sm text-emerald-100/80 max-w-xl leading-relaxed">
              Join an exclusive community of travelers exploring Karakoram glamping domes, Ottoman waterfront palaces, and secluded rainforest sanctuaries. Dispatched weekly with zero marketing clutter.
            </p>

            <form onSubmit={handleSubscribe} className="pt-2 flex flex-col sm:flex-row items-stretch gap-3 max-w-lg">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter your personal email..."
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-2xl text-xs text-white placeholder:text-emerald-200/50 focus:outline-none focus:bg-white/15 focus:border-emerald-400 transition-all font-sans"
                />
              </div>
              <button
                type="submit"
                disabled={isSubscribing}
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold tracking-wide transition-all shadow-lg shadow-emerald-900/40 cursor-pointer shrink-0 flex items-center justify-center gap-2 group disabled:opacity-60"
              >
                <span>{isSubscribing ? 'Joining...' : 'Join the Circle'}</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </form>

            {subscribeError && (
              <p className="pt-1 text-xs text-rose-300">{subscribeError}</p>
            )}

            {isSubscribed && (
              <div className="pt-2 flex items-center gap-2 text-xs text-emerald-300 animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>You are on the private invitation list. Welcome to the Curated Circle.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Deep Multi-Column Editorial Directory */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">
          {/* Brand & Manifesto Column (Span 2) */}
          <div className="lg:col-span-2 space-y-5">
            <Link to="/" className="flex items-center gap-2.5 group cursor-pointer inline-flex">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-900 to-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-900/20 group-hover:scale-105 transition-transform duration-200">
                <Building2 className="w-5 h-5 text-emerald-100" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-serif text-lg font-bold tracking-tight text-slate-900 leading-none">
                    Hotel AI
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                </div>
                <span className="text-[9px] font-mono tracking-widest text-emerald-800 uppercase font-semibold block mt-0.5">
                  LUXURY MARKETPLACE
                </span>
              </div>
            </Link>

            <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
              The sovereign reservation architecture empowering independent hotels, alpine lodges, desert sanctuaries, and heritage havelis to connect directly with discerning travelers without intermediary commissions.
            </p>

            <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Verified Sovereign Properties Worldwide</span>
            </div>

            {/* Direct Switch to Portal for Hoteliers */}
            <div className="pt-2">
              <Link
                to={user?.role === 'SUPER_ADMIN' ? '/admin' : user?.role === 'HOTEL_ADMIN' ? '/portal' : '/login'}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-emerald-900 transition-colors text-xs font-medium cursor-pointer shadow-xs"
              >
                <Hotel className="w-3.5 h-3.5 text-emerald-300" />
                <span>{user ? 'Open Operating Portal' : 'Hotelier Partner Access'}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
            </div>
          </div>

          {/* Destinations Column */}
          <div className="space-y-3.5">
            <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-900 font-bold flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-emerald-700" />
              <span>Destinations</span>
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <Link to="/search?city=Hunza" className="hover:text-emerald-800 transition-colors">
                  Hunza Valley
                </Link>
              </li>
              <li>
                <Link to="/search?city=Skardu" className="hover:text-emerald-800 transition-colors">
                  Skardu Lake
                </Link>
              </li>
              <li>
                <Link to="/search?city=Islamabad" className="hover:text-emerald-800 transition-colors">
                  Islamabad Margalla
                </Link>
              </li>
              <li>
                <Link to="/search?city=Murree" className="hover:text-emerald-800 transition-colors">
                  Murree & Bhurban
                </Link>
              </li>
              <li>
                <Link to="/search?city=Gwadar" className="hover:text-emerald-800 transition-colors">
                  Gwadar Oceanfront
                </Link>
              </li>
              <li>
                <Link to="/search?city=Lahore" className="hover:text-emerald-800 transition-colors">
                  Lahore Heritage
                </Link>
              </li>
              <li>
                <Link to="/search?city=Peshawar" className="hover:text-emerald-800 transition-colors">
                  Peshawar Old City
                </Link>
              </li>
              <li>
                <Link to="/search?city=Dubai" className="hover:text-emerald-800 transition-colors">
                  Dubai Skyline
                </Link>
              </li>
            </ul>
          </div>

          {/* Curated Collections Column */}
          <div className="space-y-3.5">
            <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-900 font-bold">
              Collections
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <Link to="/search?propertyType=GLAMPING" className="hover:text-emerald-800 transition-colors">
                  Stargazing Glamping
                </Link>
              </li>
              <li>
                <Link to="/search?propertyType=VILLA" className="hover:text-emerald-800 transition-colors">
                  Private Pool Villas
                </Link>
              </li>
              <li>
                <Link to="/search?propertyType=BOUTIQUE" className="hover:text-emerald-800 transition-colors">
                  Heritage Haveli Stays
                </Link>
              </li>
              <li>
                <Link to="/search?propertyType=RESORT" className="hover:text-emerald-800 transition-colors">
                  Coastal Ocean Resorts
                </Link>
              </li>
              <li>
                <Link to="/search?propertyType=APARTMENT" className="hover:text-emerald-800 transition-colors">
                  Skyline Lofts & Suites
                </Link>
              </li>
              <li>
                <Link to="/search?propertyType=HOTEL" className="hover:text-emerald-800 transition-colors">
                  Imperial Waterway Palaces
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-emerald-800 transition-colors flex items-center gap-1.5">
                  <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                  <span>Saved Wishlist</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Hospitality Tech Column */}
          <div className="space-y-3.5">
            <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-900 font-bold">
              Hospitality PMS
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <Link to="/portal" className="hover:text-emerald-800 transition-colors">
                  Tape Chart Matrix
                </Link>
              </li>
              <li>
                <Link to="/portal/rate-plans" className="hover:text-emerald-800 transition-colors">
                  Dynamic Rate Engine
                </Link>
              </li>
              <li>
                <Link to="/portal/promo-codes" className="hover:text-emerald-800 transition-colors">
                  Promotional Coupons
                </Link>
              </li>
              <li>
                <Link to="/portal/reservations" className="hover:text-emerald-800 transition-colors">
                  Front Desk Operations
                </Link>
              </li>
              <li>
                <Link to="/portal/reviews" className="hover:text-emerald-800 transition-colors">
                  Verified Reviews Ledger
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-emerald-800 transition-colors">
                  Super Admin Console
                </Link>
              </li>
              <li>
                <span className="text-slate-400">RESTful Cloud API</span>
              </li>
            </ul>
          </div>

          {/* Trust & Legal Column */}
          <div className="space-y-3.5">
            <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-900 font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Trust & Security</span>
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTrustDoc('support')}
                  className="hover:text-emerald-800 cursor-pointer flex items-center gap-1.5 text-left"
                >
                  <Headphones className="w-3.5 h-3.5 text-emerald-600" />
                  <span>24/7 White-Glove Support</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTrustDoc('cancellation')}
                  className="hover:text-emerald-800 cursor-pointer text-left"
                >
                  Cancellation Policies
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTrustDoc('privacy')}
                  className="hover:text-emerald-800 cursor-pointer text-left"
                >
                  Data Sovereignty & Privacy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTrustDoc('terms')}
                  className="hover:text-emerald-800 cursor-pointer text-left"
                >
                  Terms of Direct Booking
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTrustDoc('charter')}
                  className="hover:text-emerald-800 cursor-pointer text-left"
                >
                  Responsible Tourism Charter
                </button>
              </li>
              <li className="pt-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-[10px] font-mono text-emerald-800 border border-emerald-200/60">
                  <Lock className="w-3 h-3 text-emerald-700" />
                  <span>256-Bit TLS Secured</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 4. Bottom Sovereign Bar */}
      <div className="bg-[#111A13] text-slate-400 py-6 border-t border-emerald-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-center md:text-left text-slate-400">
            <span className="font-serif text-slate-200 font-semibold">Hotel AI</span>
            <span>·</span>
            <span>© {new Date().getFullYear()} Hotel AI Sovereign Hospitality Platform. All rights reserved.</span>
          </div>

          {/* Regional & Currency Badges */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>Global Multi-Tenant Edition</span>
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-emerald-300">Supported: PKR · AED · SAR · TRY · GBP · EUR · USD</span>
          </div>
        </div>
      </div>

      {/* Trust & Policy Information Modal */}
      {activeTrustDoc && TRUST_DOCS[activeTrustDoc] && (
        <div
          onClick={() => setActiveTrustDoc(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-emerald-100 shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-emerald-900">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <h4 className="font-serif text-base font-semibold text-slate-900">
                  {TRUST_DOCS[activeTrustDoc].title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveTrustDoc(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {TRUST_DOCS[activeTrustDoc].body}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveTrustDoc(null)}
                className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
