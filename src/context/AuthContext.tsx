import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types/auth';
import { api, setAccessToken } from '../api/client';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  loginWithGoogle: (data: {
    email?: string;
    name?: string;
    googleId?: string;
    avatar?: string;
    credential?: string;
  }) => Promise<User>;
  registerGuest: (data: { email: string; fullName: string; password?: string; phone?: string; nationality?: string }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('auth_user') : null;
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const hasUser = !!localStorage.getItem('auth_user');
    const hasToken = !!localStorage.getItem('auth_token') || !!localStorage.getItem('auth_refresh_token');
    return !hasUser && hasToken;
  });

  // Verify and sync existing session with backend on boot
  useEffect(() => {
    async function restoreSession() {
      const savedToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      const savedRefreshToken = typeof window !== 'undefined' ? localStorage.getItem('auth_refresh_token') : null;

      if (!savedToken && !savedRefreshToken) {
        setIsLoading(false);
        return;
      }

      try {
        // Try verifying active access token first
        if (savedToken) {
          try {
            const meRes = await api.get('/auth/me');
            if (meRes.data?.data?.user) {
              const activeUser = meRes.data.data.user;
              setUser(activeUser);
              if (typeof window !== 'undefined') {
                localStorage.setItem('auth_user', JSON.stringify(activeUser));
              }
              setIsLoading(false);
              return;
            }
          } catch (meErr: any) {
            // If not 401, don't immediately clear session (could be momentary network lag)
            if (meErr.response?.status !== 401) {
              setIsLoading(false);
              return;
            }
          }
        }

        // Access token expired or invalid; attempt refresh
        const res = await api.post('/auth/refresh', { refreshToken: savedRefreshToken });
        const { accessToken, refreshToken: newRefreshToken, user: restoredUser } = res.data.data;
        setAccessToken(accessToken);
        if (newRefreshToken && typeof window !== 'undefined') {
          localStorage.setItem('auth_refresh_token', newRefreshToken);
        }
        if (restoredUser) {
          setUser(restoredUser);
          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_user', JSON.stringify(restoredUser));
          }
        }
      } catch (err) {
        // Both access and refresh tokens failed; clear stale state
        setAccessToken(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_user');
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_refresh_token');
        }
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }
    restoreSession();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { email, password });
    const { user: loggedInUser, accessToken, refreshToken } = res.data.data;
    setAccessToken(accessToken);
    if (refreshToken && typeof window !== 'undefined') {
      localStorage.setItem('auth_refresh_token', refreshToken);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_user', JSON.stringify(loggedInUser));
    }
    setUser(loggedInUser);
    return loggedInUser;
  };

  const loginWithGoogle = async (data: {
    email?: string;
    name?: string;
    googleId?: string;
    avatar?: string;
    credential?: string;
  }): Promise<User> => {
    const res = await api.post('/auth/google', data);
    const { user: loggedInUser, accessToken, refreshToken } = res.data.data;
    setAccessToken(accessToken);
    if (refreshToken && typeof window !== 'undefined') {
      localStorage.setItem('auth_refresh_token', refreshToken);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_user', JSON.stringify(loggedInUser));
    }
    setUser(loggedInUser);
    return loggedInUser;
  };

  const registerGuest = async (data: {
    email: string;
    fullName: string;
    password?: string;
    phone?: string;
    nationality?: string;
  }): Promise<User> => {
    const res = await api.post('/guest/register', data);
    const { user: registeredUser, accessToken, token, refreshToken } = res.data.data;
    const actualToken = accessToken || token;
    setAccessToken(actualToken);
    if (refreshToken && typeof window !== 'undefined') {
      localStorage.setItem('auth_refresh_token', refreshToken);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_user', JSON.stringify(registeredUser));
    }
    setUser(registeredUser);
    return registeredUser;
  };

  const logout = async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      setAccessToken(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_refresh_token');
      }
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, loginWithGoogle, registerGuest, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
