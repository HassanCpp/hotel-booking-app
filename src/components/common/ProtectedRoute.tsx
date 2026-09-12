import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-stone-300 border-t-stone-800 rounded-full animate-spin"></div>
          <span className="text-xs uppercase tracking-widest text-stone-500 font-medium">Authenticating</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect based on their role if they try to access an unauthorized route
    if (user.role === 'SUPER_ADMIN') {
      return <Navigate to="/admin" replace />;
    }
    if (user.role === 'HOTEL_ADMIN' || user.role === 'HOTEL_STAFF') {
      return <Navigate to="/portal" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
