import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Hotel, ShieldCheck, Sparkles, Bot, MessageSquare } from 'lucide-react';
import { FloatingChatbotWidget } from '../components/marketplace/FloatingChatbotWidget';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isTenantsActive = location.pathname === '/admin' || location.pathname.startsWith('/admin/hotels');
  const isAiActive = location.pathname.startsWith('/admin/ai-governance');
  const isChatsActive = location.pathname.startsWith('/admin/chats');

  return (
    <div className="min-h-screen bg-[#F6F9F6] flex flex-col text-slate-800">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-emerald-100/80 px-6 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-800 to-emerald-600 text-white flex items-center justify-center font-serif font-bold text-sm shadow-sm shadow-emerald-800/25">
              H
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-base tracking-tight font-medium text-slate-900 leading-none">
                  Hotel Agent
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                  <ShieldCheck className="w-3 h-3 text-emerald-700" />
                  SUPER ADMIN
                </span>
              </div>
              <span className="text-[10px] font-mono text-emerald-700/80 block mt-0.5 tracking-wider">
                PLATFORM CONTROL CONSOLE
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-xs font-medium">
            <Link
              to="/admin"
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                isTenantsActive
                  ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/50'
              }`}
            >
              <Hotel className="w-3.5 h-3.5 text-emerald-700" />
              <span>Tenants & Properties</span>
            </Link>

            <Link
              to="/admin/ai-governance"
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                isAiActive
                  ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>AI Governance & Audit</span>
            </Link>

            <Link
              to="/admin/chats"
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                isChatsActive
                  ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/50'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
              <span>Chats Viewer</span>
            </Link>

            <Link
              to="/portal"
              className="px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/50 transition-all"
            >
              <Bot className="w-3.5 h-3.5 text-emerald-700" />
              <span>Hotel Operations Portal</span>
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-slate-500 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200/60">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-slate-600 font-medium">SYSTEM ONLINE</span>
          </div>

          <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-semibold text-slate-900 block">{user?.fullName}</span>
              <span className="text-[10px] uppercase font-mono text-emerald-700 block tracking-wider font-medium">
                {user?.role}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-xs flex items-center justify-center border border-emerald-200">
              {user?.fullName ? user.fullName[0] : 'A'}
            </div>
            <button
              onClick={handleLogout}
              title="Log out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
      <footer className="border-t border-emerald-100/60 bg-white py-4 px-6 text-center text-[11px] text-slate-400">
        Enterprise Hospitality Management Infrastructure & Multi-Tenant Commerce
      </footer>

      {/* Floating AI Concierge Chatbot Widget */}
      <FloatingChatbotWidget />
    </div>
  );
};
