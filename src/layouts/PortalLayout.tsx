import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Building, BedDouble, CalendarDays, Settings, Percent, Tag, Star, Bot, ShieldCheck, Radio } from 'lucide-react';
import { FloatingChatbotWidget } from '../components/marketplace/FloatingChatbotWidget';

export const PortalLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const navLinks = [
    { name: 'Overview', path: '/portal', icon: Building },
    { name: 'Reservations', path: '/portal/reservations', icon: CalendarDays },
    { name: 'Availability & Tape Chart', path: '/portal/availability', icon: BedDouble },
    { name: 'Rate Plans', path: '/portal/rate-plans', icon: Percent },
    { name: 'Promo Codes', path: '/portal/promo-codes', icon: Tag },
    { name: 'Guest Reviews', path: '/portal/reviews', icon: Star },
    { name: 'AI Knowledge Base', path: '/portal/knowledge', icon: Bot },
    ...(isSuperAdmin
      ? [
          {
            name: 'AI Surveillance & Audit',
            path: '/admin/ai-governance',
            icon: Radio,
            isSurveillance: true,
          },
        ]
      : []),
    { name: 'Settings', path: '/portal/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F6F9F6] flex flex-col text-slate-800">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-emerald-100/80 px-6 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-800 to-emerald-600 text-white font-serif flex items-center justify-center font-bold text-sm shadow-sm shadow-emerald-800/25">
              {user?.hotelAccountName ? user.hotelAccountName[0] : 'H'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-base tracking-tight font-medium text-slate-900 leading-none">
                  {user?.hotelAccountName || 'Hotel Operating Portal'}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Active
                </span>
              </div>
              <span className="text-[10px] font-mono text-emerald-700 block mt-0.5 tracking-wider font-medium">
                TENANT ID: {user?.hotelAccountId?.slice(-8) || 'GLOBAL'}
              </span>
            </div>
          </div>
        </div>

        {/* Right User & Logout */}
        <div className="flex items-center gap-4">
          {isSuperAdmin && (
            <Link
              to="/admin/ai-governance"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
              <span>Super Admin Console</span>
            </Link>
          )}

          <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-semibold text-slate-900 block">{user?.fullName}</span>
              <span className="text-[10px] uppercase font-mono text-emerald-700 block tracking-wider font-medium">
                {user?.role}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-xs flex items-center justify-center border border-emerald-200">
              {user?.fullName ? user.fullName[0] : 'H'}
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Sub Navigation Bar with Forest Green Highlights */}
      <nav className="border-b border-emerald-100/70 bg-white px-6 py-2 flex items-center gap-1.5 overflow-x-auto text-xs shadow-xs">
        {navLinks.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          const isSurveillance = (item as any).isSurveillance;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 text-xs ${
                isActive
                  ? 'bg-emerald-800 text-white font-semibold shadow-xs shadow-emerald-900/20'
                  : isSurveillance
                  ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80 hover:bg-emerald-100'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : isSurveillance ? 'text-emerald-700 animate-pulse' : 'text-slate-400'}`} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 sm:p-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-emerald-100/60 bg-white py-4 px-6 text-center text-[11px] text-slate-400">
        {user?.hotelAccountName} — Hotel Operations Workspace
      </footer>

      {/* Floating AI Concierge Chatbot Widget */}
      <FloatingChatbotWidget />
    </div>
  );
};
