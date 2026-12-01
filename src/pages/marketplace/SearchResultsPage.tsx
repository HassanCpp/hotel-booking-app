import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { PropertyCard } from '../../components/marketplace/PropertyCard';
import type { MarketplacePropertyCardItem } from '../../components/marketplace/PropertyCard';
import { SlidersHorizontal, MapPin } from 'lucide-react';

export const SearchResultsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const city = searchParams.get('city') || '';
  const propertyType = searchParams.get('propertyType') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const adults = searchParams.get('adults') || '2';

  const [properties, setProperties] = useState<MarketplacePropertyCardItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters state
  const [sortBy, setSortBy] = useState<'RECOMMENDED' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING'>('RECOMMENDED');
  const [minStarRating, setMinStarRating] = useState<number>(0);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState<boolean>(false);
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(100000);

  const fetchSearchResults = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (city) params.set('city', city);
      if (propertyType) params.set('propertyType', propertyType);
      if (checkIn) params.set('checkIn', checkIn);
      if (checkOut) params.set('checkOut', checkOut);
      if (adults) params.set('adults', adults);

      const res = await api.get(`/marketplace/search?${params.toString()}`);
      setProperties(res.data.data.properties || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to search properties');
    } finally {
      setIsLoading(false);
    }
  }, [city, propertyType, checkIn, checkOut, adults]);

  useEffect(() => {
    fetchSearchResults();
  }, [fetchSearchResults]);

  // Apply in-memory sort and secondary filters
  const filteredAndSorted = properties
    .filter((p) => {
      if (minStarRating > 0 && (p.starRating || 0) < minStarRating) return false;
      if (p.startingPrice && p.startingPrice > maxPriceFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'PRICE_ASC') return (a.startingPrice || 0) - (b.startingPrice || 0);
      if (sortBy === 'PRICE_DESC') return (b.startingPrice || 0) - (a.startingPrice || 0);
      if (sortBy === 'RATING') return (b.averageRating || 0) - (a.averageRating || 0);
      return 0; // Default recommended
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Search Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-emerald-100">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
            SEARCH RESULTS
          </span>
          <h1 className="text-2xl font-serif text-slate-900 font-medium mt-0.5">
            {city
              ? `Stays in ${city}`
              : propertyType
              ? `${propertyType.charAt(0) + propertyType.slice(1).toLowerCase()} Collection`
              : 'All Luxury Properties'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {filteredAndSorted.length} propert{filteredAndSorted.length === 1 ? 'y' : 'ies'} found
            {checkIn && checkOut ? ` · ${checkIn} to ${checkOut}` : ''}
          </p>
        </div>

        {/* Filter & Sort Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
              minStarRating > 0 || maxPriceFilter < 100000
                ? 'border-emerald-800 bg-emerald-50 text-emerald-900 font-semibold'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {(minStarRating > 0 || maxPriceFilter < 100000) && (
              <span className="w-2 h-2 rounded-full bg-emerald-700" />
            )}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-700"
          >
            <option value="RECOMMENDED">Sort: Recommended</option>
            <option value="PRICE_ASC">Price: Low to High</option>
            <option value="PRICE_DESC">Price: High to Low</option>
            <option value="RATING">Highest Guest Rating</option>
          </select>
        </div>
      </div>

      {/* Expanded Filter Panel */}
      {isFilterDrawerOpen && (
        <div className="p-5 bg-white border border-emerald-100 rounded-2xl shadow-sm space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-900">Refine Search Results</span>
            <button
              onClick={() => {
                setMinStarRating(0);
                setMaxPriceFilter(100000);
              }}
              className="text-xs text-emerald-800 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Price Cap Slider */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700">Max Nightly Price</label>
                <span className="font-mono text-xs font-semibold text-emerald-800">
                  {maxPriceFilter >= 100000 ? 'Any' : `Up to ${maxPriceFilter.toLocaleString()}`}
                </span>
              </div>
              <input
                type="range"
                min="500"
                max="100000"
                step="500"
                value={maxPriceFilter}
                onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                className="w-full accent-emerald-800 cursor-pointer"
              />
            </div>

            {/* Star Classification Filter */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Minimum Hotel Stars
              </label>
              <div className="flex gap-2">
                {[0, 3, 4, 5].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => setMinStarRating(stars)}
                    className={`flex-1 py-1.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      minStarRating === stars
                        ? 'bg-emerald-800 text-white border-emerald-900 font-semibold'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {stars === 0 ? 'Any' : `${stars} ★`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grid of Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="animate-pulse space-y-3">
              <div className="aspect-square bg-slate-200 rounded-2xl" />
              <div className="h-4 bg-slate-200 rounded-md w-3/4" />
              <div className="h-3 bg-slate-200 rounded-md w-1/2" />
              <div className="h-4 bg-slate-200 rounded-md w-1/3" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="py-16 text-center text-xs text-rose-600 bg-white rounded-2xl border border-rose-100 p-8">
          {error}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-emerald-100/80 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
            <MapPin className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-lg text-slate-900 font-medium">
            No Stays Found Matching Criteria
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try broadening your dates or clearing filters to see all available properties.
          </p>
          <button
            onClick={() => {
              setSearchParams({});
              setMinStarRating(0);
              setMaxPriceFilter(100000);
            }}
            className="px-4 py-2 bg-emerald-800 text-white rounded-xl text-xs font-semibold hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            Show All Properties
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredAndSorted.map((property) => (
            <PropertyCard key={property._id} property={property} />
          ))}
        </div>
      )}
    </div>
  );
};
