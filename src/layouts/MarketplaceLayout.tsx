import React, { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { SearchPill } from '../components/marketplace/SearchPill';
import { AuthModal } from '../components/marketplace/AuthModal';
import {
  Building2,
  Menu,
  User as UserIcon,
  CalendarDays,
  Heart,
  LogOut,
  ShieldCheck,
  Award,
  Clock,
  ArrowUpRight,
} from 'lucide-react';

export const MarketplaceLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { wishlistCount } = useWishlist();
  const navigate = useNavigate();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setIsProfileMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F6F9F6] flex flex-col text-slate-800 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* 1. Global Floating Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-emerald-100/70 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand Logo & Crest (Left balanced column) */}
          <div className="flex-1 flex items-center justify-start min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group cursor-pointer">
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
          </div>

          {/* Centered Floating Airbnb Search Bar (Centered column) */}
          <div className="hidden sm:flex items-center justify-center shrink-0 w-full max-w-md lg:max-w-xl">
            <SearchPill />
          </div>

          {/* Right Navigation & Profile Controls (Right balanced column) */}
          <div className="flex-1 flex items-center justify-end gap-3 min-w-0">
            {/* Direct Switch to Portal for Staff/Admins */}
            {user && (user.role === 'HOTEL_ADMIN' || user.role === 'SUPER_ADMIN') && (
              <Link
                to={user.role === 'SUPER_ADMIN' ? '/admin' : '/portal'}
                className="hidden md:flex items-center gap-1 px-3 py-1.5 rounded-full border border-emerald-200 text-xs font-medium text-emerald-800 hover:bg-emerald-50 transition-colors"
              >
                <span>Operating Portal</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}

            {/* Currency Pill */}
            <span className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono text-slate-600 bg-slate-100 border border-slate-200">
              PKR (Rs)
            </span>

            {/* Saved Wishlist Link Pill with Counter */}
            <Link
              to="/wishlist"
              className="relative p-2 rounded-full text-slate-600 hover:text-rose-600 hover:bg-rose-50/70 transition-colors flex items-center justify-center cursor-pointer"
              title="Saved Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* User Profile / Auth Gate Pill Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  if (user) {
                    setIsProfileMenuOpen(!isProfileMenuOpen);
                  } else {
                    setIsAuthModalOpen(true);
                  }
                }}
                className="flex items-center gap-2.5 p-1.5 pl-3 border border-slate-200 hover:border-emerald-300 rounded-full bg-white hover:shadow-md transition-all cursor-pointer"
              >
                <Menu className="w-4 h-4 text-slate-500" />
                {user ? (
                  <div className="w-8 h-8 rounded-full bg-emerald-800 text-white font-semibold text-xs flex items-center justify-center border border-emerald-900">
                    {user.fullName ? user.fullName[0].toUpperCase() : 'G'}
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
              </button>

              {/* Profile Dropdown Menu */}
              {isProfileMenuOpen && user && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-emerald-100 shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900 block truncate">
                      {user.fullName}
                    </span>
                    <span className="text-[11px] text-slate-400 block truncate">
                      {user.email}
                    </span>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/guest/bookings"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900 transition-colors"
                    >
                      <CalendarDays className="w-4 h-4 text-emerald-700" />
                      <span>My Reservations</span>
                    </Link>

                    <Link
                      to="/wishlist"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900 transition-colors"
                    >
                      <Heart className="w-4 h-4 text-rose-500" />
                      <div className="flex items-center justify-between flex-1">
                        <span>Saved Wishlist</span>
                        {wishlistCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-100 text-rose-700 font-semibold">
                            {wishlistCount}
                          </span>
                        )}
                      </div>
                    </Link>

                    {user.role === 'HOTEL_ADMIN' && (
                      <Link
                        to="/portal"
                        onClick={() => setIsProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900 transition-colors"
                      >
                        <Building2 className="w-4 h-4 text-emerald-700" />
                        <span>Hotel Operations Portal</span>
                      </Link>
                    )}
                  </div>

                  <div className="pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Search Bar Row */}
        <div className="sm:hidden px-4 pb-3">
          <SearchPill />
        </div>
      </header>

      {/* 2. Main Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* 3. Luxury Editorial Marketplace Footer */}
      <footer className="bg-white border-t border-emerald-100/70 mt-16">
        {/* Value Proposition Bar */}
        <div className="border-b border-emerald-100/50 py-8 bg-[#FBFDFB]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900">100% Verified Guest Reviews</h4>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Only travelers who have checked out can submit ratings across the 6 hospitality categories.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200">
                <Award className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900">Direct Hotel Rates & Promos</h4>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Book directly with verified properties without middleman markups or hidden fees.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200">
                <Clock className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900">Front Desk Confirmation Gate</h4>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Hotel managers approve each booking to guarantee room readiness before release.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Links & Copyright */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-serif font-medium text-slate-700">Hotel AI</span>
            <span>· © {new Date().getFullYear()} Hotel AI Operating Platform. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6">
            <span className="hover:text-emerald-800 cursor-pointer">Privacy</span>
            <span className="hover:text-emerald-800 cursor-pointer">Terms</span>
            <span className="hover:text-emerald-800 cursor-pointer">Destinations</span>
            <span className="hover:text-emerald-800 cursor-pointer">Hotel Operations</span>
          </div>
        </div>
      </footer>

      {/* Global Auth Gate Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
};
