import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Hotel, LogOut } from 'lucide-react';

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
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-stone-200/80 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-stone-900 text-white flex items-center justify-center font-serif font-bold text-sm">
              H
            </div>
            <span className="font-serif text-lg tracking-tight font-medium text-stone-900">
              Super Admin Console
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-xs font-medium text-stone-600 bg-stone-100/80 p-1 rounded-lg">
            <Link
              to="/admin"
              className="px-3 py-1.5 rounded-md bg-white text-stone-900 shadow-xs flex items-center gap-1.5"
            >
              <Hotel className="w-3.5 h-3.5" />
              <span>Hotels & Tenants</span>
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            PLATFORM ACTIVE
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
              className="p-2 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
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
      <footer className="border-t border-stone-200/60 py-4 px-6 text-center text-xs text-stone-400">
        AI Hotel Agent — Super Admin Infrastructure Workspace
      </footer>
    </div>
  );
};
