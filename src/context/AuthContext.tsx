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
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Check existing session on boot via silent refresh
  useEffect(() => {
    async function restoreSession() {
      try {
        const res = await api.post('/auth/refresh');
        const { accessToken, user: restoredUser } = res.data.data;
        setAccessToken(accessToken);
        setUser(restoredUser);
      } catch (err) {
        // No valid refresh token, user stays logged out
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }
    restoreSession();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { email, password });
    const { user: loggedInUser, accessToken } = res.data.data;
    setAccessToken(accessToken);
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
    const { user: loggedInUser, accessToken } = res.data.data;
    setAccessToken(accessToken);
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
    const { user: registeredUser, accessToken } = res.data.data;
    setAccessToken(accessToken);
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
