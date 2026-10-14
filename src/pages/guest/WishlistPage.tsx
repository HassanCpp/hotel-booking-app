import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { api } from '../../api/client';
import { PropertyCard } from '../../components/marketplace/PropertyCard';
import type { MarketplacePropertyCardItem } from '../../components/marketplace/PropertyCard';
import { Heart, Compass, ArrowLeft } from 'lucide-react';

export const WishlistPage: React.FC = () => {
  const { user } = useAuth();
  const { savedIds } = useWishlist();
  const [properties, setProperties] = useState<MarketplacePropertyCardItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchSavedProperties = async () => {
      setIsLoading(true);
      setError(null);
      try {
        if (user && user.role === 'GUEST') {
          // Fetch populated saved properties from server
          const res = await api.get('/guest/saved-properties');
          if (isMounted) {
            const list = res.data?.data?.savedProperties || [];
            setProperties(list);
          }
        } else {
          // Visitor mode: fetch all published and filter by local savedIds
          const res = await api.get('/marketplace/properties?limit=100');
          if (isMounted) {
            const allProps: MarketplacePropertyCardItem[] = res.data?.data?.properties || [];
            setProperties(allProps);
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load wishlist');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchSavedProperties();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Derive displayed properties optimistically based on savedIds (safeguard against nulls)
  const displayedProperties = properties.filter((p) => p && p._id && savedIds.has(p._id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Header */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-emerald-800 transition-colors mb-3 font-medium cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </Link>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
              <Heart className="w-5 h-5 fill-rose-500" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-serif font-medium text-slate-900">
                Your Wishlist & Favorites
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {displayedProperties.length} saved stay{displayedProperties.length === 1 ? '' : 's'} ready for your next escape
              </p>
            </div>
          </div>

          {!user && displayedProperties.length > 0 && (
            <div className="text-xs text-stone-500 bg-emerald-50/80 border border-emerald-200/80 rounded-xl px-3.5 py-2">
              <span className="font-semibold text-emerald-900">Visiting as guest:</span> Your wishlist is saved locally in this browser.
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="animate-pulse space-y-3">
              <div className="aspect-square bg-slate-200 rounded-2xl" />
              <div className="h-4 bg-slate-200 rounded-md w-3/4" />
              <div className="h-3 bg-slate-200 rounded-md w-1/2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-8 text-center text-xs text-rose-600 bg-white border border-rose-100 rounded-2xl">
          {error}
        </div>
      ) : displayedProperties.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-stone-200 p-8 max-w-lg mx-auto space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-medium text-slate-900">No saved stays yet</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              As you explore our luxury marketplace, click the heart icon on any hotel or suite to save it here for effortless future booking.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-800 hover:bg-emerald-900 text-white rounded-2xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Properties</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {displayedProperties.map((property) => (
            <PropertyCard key={property._id} property={property} isSaved={true} />
          ))}
        </div>
      )}
    </div>
  );
};
