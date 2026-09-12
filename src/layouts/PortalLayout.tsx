import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, BedDouble, FileText, CalendarCheck, LogOut, Sparkles } from 'lucide-react';

export const PortalLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { name: 'Overview', path: '/portal', icon: Building2 },
    { name: 'Properties', path: '/portal#properties', icon: Building2 },
    { name: 'Rooms & Rates', path: '/portal#rooms', icon: BedDouble },
    { name: 'Knowledge (RAG)', path: '/portal#rag', icon: FileText },
    { name: 'Reservations', path: '/portal#bookings', icon: CalendarCheck },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col selection:bg-amber-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200/80 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-stone-900 text-stone-100 font-serif flex items-center justify-center font-semibold text-sm shadow-xs">
              {user?.hotelAccountName ? user.hotelAccountName[0] : 'H'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg tracking-tight font-medium text-stone-900 leading-none">
                  {user?.hotelAccountName || 'Hotel Operating Portal'}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/50">
                  Active Tenant
                </span>
              </div>
              <span className="text-[10px] font-mono text-stone-400 block mt-0.5">
                TENANT SCOPED: {user?.hotelAccountId?.slice(-8) || 'GLOBAL'}
              </span>
            </div>
          </div>
        </div>

        {/* Right User & Logout */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-stone-500 bg-stone-50 border border-stone-200/60 px-3 py-1 rounded-full">
            <Sparkles className="w-3 h-3 text-amber-600" />
            <span>AI AGENT ONLINE</span>
          </div>

          <div className="flex items-center gap-3 pl-3 border-l border-stone-200">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-medium text-stone-900 block">{user?.fullName}</span>
              <span className="text-[10px] uppercase font-mono text-stone-400 block tracking-wider">
                {user?.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Sub Navigation Bar */}
      <nav className="border-b border-stone-100 bg-stone-50/50 px-6 py-2 flex items-center gap-2 overflow-x-auto text-xs">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all font-medium ${
                isActive
                  ? 'bg-white text-stone-900 shadow-xs border border-stone-200/60'
                  : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-stone-400" />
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
      <footer className="border-t border-stone-100 py-4 px-6 text-center text-xs text-stone-400 font-light">
        {user?.hotelAccountName} — Powered by AI Hotel Agent
      </footer>
    </div>
  );
};
