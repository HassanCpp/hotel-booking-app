import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut } from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-stone-200 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-stone-900 text-white flex items-center justify-center font-serif font-medium text-xs">
              H
            </div>
            <span className="font-serif text-base tracking-tight font-medium text-stone-900">
              Super Admin Console
            </span>
          </div>

          <div className="hidden sm:flex items-center text-xs font-medium text-stone-600">
            <Link
              to="/admin"
              className="px-3 py-1.5 rounded-lg bg-stone-100 text-stone-900 flex items-center gap-1.5"
            >
              <span>Tenants & Properties</span>
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-stone-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            <span>SYSTEM ONLINE</span>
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
              title="Log out"
              className="p-2 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 sm:p-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200/80 py-4 px-6 text-center text-[11px] text-stone-400">
        Enterprise Hospitality Management Infrastructure
      </footer>
    </div>
  );
};
