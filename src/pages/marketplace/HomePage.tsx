import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { CategoryFilterStrip } from '../../components/marketplace/CategoryFilterStrip';
import { PropertyCard } from '../../components/marketplace/PropertyCard';
import type { MarketplacePropertyCardItem } from '../../components/marketplace/PropertyCard';
import { Sparkles, MapPin, Star, Globe, Award, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DetectedLocation {
  countryCode: string;
  countryName: string;
  source: string;
  timezone?: string;
}

interface DestinationItem {
  _id: string;
  city: string;
  country: string;
  countryCode: string;
  subtitle: string;
  coverImage: string;
  isPopular?: boolean;
}

export const HomePage: React.FC = () => {
  const [properties, setProperties] = useState<MarketplacePropertyCardItem[]>([]);
  const [featuredProperties, setFeaturedProperties] = useState<MarketplacePropertyCardItem[]>([]);
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);
  const [detectedLocation, setDetectedLocation] = useState<DetectedLocation | null>(null);
  const [availableCountries, setAvailableCountries] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('');
  const [isCountryMenuOpen, setIsCountryMenuOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHomeFeed = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const query = countryFilter ? `?country=${encodeURIComponent(countryFilter)}` : '';
        const res = await api.get(`/marketplace/home-feed${query}`);
        const data = res.data.data;

        setProperties(data.properties || []);
        setFeaturedProperties(data.featuredProperties || []);
        setDestinations(data.destinations || []);
        setDetectedLocation(data.detectedLocation || null);
        setAvailableCountries(data.availableCountries || []);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load home feed');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHomeFeed();
  }, [countryFilter]);

  const filteredProperties = properties.filter((p) => {
    if (selectedCategory === 'ALL') return true;
    if (selectedCategory === 'BOUTIQUE') return p.propertyType === 'BOUTIQUE';
    if (selectedCategory === 'LUXURY') return (p.starRating || 0) >= 5 || (p.averageRating || 0) >= 4.8;
    if (selectedCategory === 'VILLA') return p.propertyType === 'VILLA' || p.propertyType === 'APARTMENT';
    if (selectedCategory === 'RESORT') return p.propertyType === 'RESORT';
    if (selectedCategory === 'GLAMPING') return p.propertyType === 'GLAMPING' || p.propertyType === 'LODGE';
    if (selectedCategory === 'MOUNTAIN') {
      const text = `${p.name} ${p.description} ${p.address?.city || ''}`.toLowerCase();
      return /mountain|valley|hunza|skardu|murree|alula|al ula|ridge|chalet|alpine|hill/i.test(text);
    }
    if (selectedCategory === 'CITY_CENTER') {
      const city = p.address?.city?.toLowerCase() || '';
      return ['lahore', 'karachi', 'islamabad', 'dubai', 'london', 'paris', 'tokyo', 'new york', 'riyadh', 'istanbul'].some(c => city.includes(c));
    }
    if (selectedCategory === 'POOL') {
      return p.amenities?.some((a: string) => /pool|jacuzzi|swim|beach/i.test(a));
    }
    if (selectedCategory === 'FAMILY') {
      return (p.starRating || 0) >= 4;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* 1. Category Filter Strip (Sticky) */}
      <CategoryFilterStrip
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* 2. Hero Editorial Banner with Geo-Personalization */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-900 text-white p-8 sm:p-12 shadow-xl shadow-emerald-950/10">
          <div className="relative z-10 max-w-3xl space-y-4">
            {/* Geo Location & Country Switcher Pill */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] font-mono tracking-wider text-emerald-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>VERIFIED DIRECT HOSPITALITY</span>
              </div>

              {detectedLocation && (
                <div className="relative inline-block text-left">
                  <button
                    type="button"
                    onClick={() => setIsCountryMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-800/80 hover:bg-emerald-700/80 backdrop-blur-md border border-emerald-600/40 text-[11px] font-mono tracking-wide text-emerald-100 cursor-pointer transition-colors"
                  >
                    <Globe className="w-3 h-3 text-emerald-300" />
                    <span>
                      {countryFilter ? `Region: ${countryFilter}` : `Curated for: ${detectedLocation.countryName}`}
                    </span>
                    <ChevronDown className="w-3 h-3 text-emerald-300" />
                  </button>

                  {/* Country Selector Menu */}
                  {isCountryMenuOpen && (
                    <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700 shadow-2xl py-2 z-50 text-xs">
                      <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800 mb-1">
                        Select Exploration Region
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCountryFilter('');
                          setIsCountryMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 hover:bg-emerald-800/50 flex items-center justify-between cursor-pointer ${
                          !countryFilter ? 'text-emerald-300 font-semibold' : 'text-slate-300'
                        }`}
                      >
                        <span>Auto-Detect ({detectedLocation.countryName})</span>
                        {!countryFilter && <span className="text-[10px]">✓</span>}
                      </button>

                      {availableCountries.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setCountryFilter(c);
                            setIsCountryMenuOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 hover:bg-emerald-800/50 flex items-center justify-between cursor-pointer ${
                            countryFilter === c ? 'text-emerald-300 font-semibold' : 'text-slate-300'
                          }`}
                        >
                          <span>{c}</span>
                          {countryFilter === c && <span className="text-[10px]">✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight leading-tight">
              Exceptional Stays. Verified Reviews. Direct Booking.
            </h1>
            <p className="text-emerald-100/80 text-xs sm:text-sm leading-relaxed max-w-xl">
              Handpicked boutique hotels, heritage courtyards, and luxury suites. Every single review is verified by front-desk checkout.
            </p>
          </div>

          {/* Subtle background glow */}
          <div className="absolute right-0 bottom-0 w-96 h-96 bg-emerald-700/20 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* 3. Super Admin Featured Spotlights (If any properties are flagged isFeaturedOnHome) */}
        {featuredProperties.length > 0 && selectedCategory === 'ALL' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Award className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h2 className="text-xl font-serif font-medium text-slate-900">
                    Editor's Spotlight & Featured Stays
                  </h2>
                  <p className="text-xs text-slate-500">
                    Curated flagship properties selected by our hospitality editors
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featuredProperties.map((property) => (
                <div key={property._id} className="relative group">
                  <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-slate-900/85 backdrop-blur-md border border-white/20 text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-300 shadow-sm flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>Featured Stay</span>
                  </div>
                  <PropertyCard property={property} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Main Property Catalog Grid (Airbnb 4-column layout) */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-serif font-medium text-slate-900">
                {countryFilter
                  ? `${countryFilter} — ${selectedCategory === 'ALL' ? 'Verified Stays' : `${selectedCategory} Collection`}`
                  : selectedCategory === 'ALL'
                  ? 'All Verified Properties'
                  : `${selectedCategory} Collection`}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {filteredProperties.length} verified propert{filteredProperties.length === 1 ? 'y' : 'ies'} ready for reservation
              </p>
            </div>
          </div>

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
          ) : filteredProperties.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-3xl border border-emerald-100/80 p-8">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto mb-3">
                <Star className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-base text-slate-900 font-medium">No Properties in this category</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Try selecting "All Stays" or search for another destination.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredProperties.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
          )}
        </div>

        {/* 5. Dynamic Destinations Strip (Super Admin Curated & Geo-Targeted) */}
        {destinations.length > 0 && (
          <div className="pt-8 border-t border-emerald-100/60">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
                  CURATED DESTINATIONS
                </span>
                <h2 className="text-xl font-serif font-medium text-slate-900 mt-0.5">
                  Explore Handpicked Cities & Regions
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {destinations.map((item) => (
                <Link
                  key={item._id}
                  to={`/search?city=${encodeURIComponent(item.city)}`}
                  className="group relative aspect-4/3 rounded-2xl overflow-hidden shadow-xs cursor-pointer block border border-slate-200/60 transition-transform hover:-translate-y-0.5"
                >
                  <img
                    src={item.coverImage}
                    alt={item.city}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-4 text-white">
                    <div className="flex items-center gap-1 text-[10px] font-mono text-emerald-300">
                      <MapPin className="w-3 h-3" />
                      <span>{item.country.toUpperCase()}</span>
                    </div>
                    <h4 className="font-serif font-bold text-base mt-0.5">{item.city}</h4>
                    <p className="text-[10px] text-slate-300 truncate">{item.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
