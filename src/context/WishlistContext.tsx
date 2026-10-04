import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

interface WishlistContextType {
  savedIds: Set<string>;
  isSaved: (propertyId: string) => boolean;
  toggleWishlist: (propertyId: string) => Promise<boolean>;
  wishlistCount: number;
  refreshWishlist: () => Promise<void>;
  isLoading: boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'ai_hotel_wishlist_ids';

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [savedIds, setSavedIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshWishlist = useCallback(async () => {
    if (!user || user.role !== 'GUEST') return;

    setIsLoading(true);
    try {
      const res = await api.get('/guest/saved-properties');
      const properties: any[] = res.data?.data?.savedProperties || [];
      const ids = new Set(properties.map((p) => (typeof p === 'object' ? p._id : p)));
      setSavedIds(ids);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(ids)));
    } catch (err) {
      console.warn('[Wishlist] Failed to fetch server saved properties:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Fetch when guest logs in
  useEffect(() => {
    if (user && user.role === 'GUEST') {
      refreshWishlist();
    }
  }, [user, refreshWishlist]);

  const isSaved = useCallback(
    (propertyId: string) => {
      return savedIds.has(propertyId);
    },
    [savedIds]
  );

  const toggleWishlist = async (propertyId: string): Promise<boolean> => {
    const isCurrentlySaved = savedIds.has(propertyId);
    const nextSaved = new Set(savedIds);

    if (isCurrentlySaved) {
      nextSaved.delete(propertyId);
    } else {
      nextSaved.add(propertyId);
    }

    // Optimistic UI update
    setSavedIds(nextSaved);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(nextSaved)));

    // If authenticated guest, sync with backend
    if (user && user.role === 'GUEST') {
      try {
        if (isCurrentlySaved) {
          await api.delete(`/guest/saved-properties/${propertyId}`);
        } else {
          await api.post(`/guest/saved-properties/${propertyId}`);
        }
      } catch (err) {
        console.error('[Wishlist] Failed to sync toggle with server:', err);
        // Revert on failure
        setSavedIds(savedIds);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
        return isCurrentlySaved;
      }
    }

    return !isCurrentlySaved;
  };

  return (
    <WishlistContext.Provider
      value={{
        savedIds,
        isSaved,
        toggleWishlist,
        wishlistCount: savedIds.size,
        refreshWishlist,
        isLoading,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
