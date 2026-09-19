import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut } from 'lucide-react';

export const PortalLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { name: 'Overview', path: '/portal' },
    { name: 'Properties', path: '/portal#properties' },
    { name: 'Rooms & Rates', path: '/portal#rooms' },
    { name: 'Knowledge', path: '/portal#rag' },
    { name: 'Reservations', path: '/portal#bookings' },
    { name: 'Settings', path: '/portal/settings' },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF9] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 bg-white border-b border-stone-200 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-stone-900 text-stone-100 font-serif flex items-center justify-center font-medium text-xs">
              {user?.hotelAccountName ? user.hotelAccountName[0] : 'H'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-base tracking-tight font-medium text-stone-900 leading-none">
                  {user?.hotelAccountName || 'Hotel Operating Portal'}
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                  Active
                </span>
              </div>
              <span className="text-[10px] font-mono text-stone-400 block mt-0.5">
                TENANT ID: {user?.hotelAccountId?.slice(-8) || 'GLOBAL'}
              </span>
            </div>
          </div>
        </div>

        {/* Right User & Logout */}
        <div className="flex items-center gap-4">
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
              className="p-2 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Sub Navigation Bar */}
      <nav className="border-b border-stone-200/70 bg-white px-6 py-2 flex items-center gap-1.5 overflow-x-auto text-xs">
        {navLinks.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`px-3 py-1.5 rounded-lg transition-colors text-xs font-medium ${
                isActive
                  ? 'bg-stone-100 text-stone-900 font-semibold'
                  : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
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
      <footer className="border-t border-stone-200/80 py-4 px-6 text-center text-[11px] text-stone-400">
        {user?.hotelAccountName} — Hotel Operations Workspace
      </footer>
    </div>
  );
};
