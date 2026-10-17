import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Calendar, Minus, Plus } from 'lucide-react';
import { api } from '../../api/client';

interface SearchPillProps {
  initialExpanded?: boolean;
}

export const SearchPill: React.FC<SearchPillProps> = ({ initialExpanded = false }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isExpanded, setIsExpanded] = useState<boolean>(initialExpanded);
  const [activePanel, setActivePanel] = useState<'city' | 'dates' | 'guests' | null>(null);

  // Search parameters state
  const [city, setCity] = useState<string>(searchParams.get('city') || '');
  const [checkIn, setCheckIn] = useState<string>(
    searchParams.get('checkIn') ||
      new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [checkOut, setCheckOut] = useState<string>(
    searchParams.get('checkOut') ||
      new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );
  const [adults, setAdults] = useState<number>(Number(searchParams.get('adults')) || 2);
  const [children, setChildren] = useState<number>(Number(searchParams.get('children')) || 0);

  // Available cities list
  const [availableCities, setAvailableCities] = useState<Array<{ name: string; count: number }>>([]);

  useEffect(() => {
    const fetchCities = async () => {
      try {
        const res = await api.get('/marketplace/cities');
        setAvailableCities(res.data.data.cities || []);
      } catch (err) {
        // Fallback default popular cities if backend empty
        setAvailableCities([
          { name: 'Lahore', count: 4 },
          { name: 'Islamabad', count: 3 },
          { name: 'Karachi', count: 2 },
          { name: 'Dubai', count: 1 },
        ]);
      }
    };
    fetchCities();
  }, []);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActivePanel(null);
        if (!initialExpanded) {
          setIsExpanded(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [initialExpanded]);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (adults) params.set('adults', String(adults));
    if (children) params.set('children', String(children));

    setActivePanel(null);
    setIsExpanded(false);
    navigate(`/search?${params.toString()}`);
  };

  const totalGuests = adults + children;

  return (
    <div ref={containerRef} className="relative w-full max-w-3xl mx-auto">
      {/* 1. Compact Airbnb Search Pill */}
      {!isExpanded ? (
        <button
          type="button"
          onClick={() => {
            setIsExpanded(true);
            setActivePanel('city');
          }}
          className="w-full bg-white hover:bg-slate-50 border border-emerald-100/90 hover:border-emerald-300 rounded-full px-5 py-2.5 shadow-md shadow-emerald-950/5 flex items-center justify-between transition-all duration-200 cursor-pointer"
        >
          <div className="flex items-center divide-x divide-slate-200 text-xs">
            <span className="font-semibold text-slate-800 pr-3.5 pl-1 truncate max-w-[130px]">
              {city || 'Anywhere'}
            </span>
            <span className="text-slate-600 px-3.5 hidden sm:inline">
              {checkIn && checkOut
                ? `${new Date(checkIn).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${new Date(checkOut).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
                : 'Any week'}
            </span>
            <span className="text-slate-500 pl-3.5 hidden md:inline">
              {totalGuests > 0 ? `${totalGuests} guest${totalGuests > 1 ? 's' : ''}` : 'Add guests'}
            </span>
          </div>

          <div className="w-8 h-8 rounded-full bg-emerald-800 hover:bg-emerald-900 text-white flex items-center justify-center shrink-0 shadow-xs shadow-emerald-900/30 transition-transform active:scale-95">
            <Search className="w-3.5 h-3.5" />
          </div>
        </button>
      ) : (
        /* 2. Expanded Airbnb Interactive Search Bar */
        <div className="bg-white rounded-3xl border border-emerald-200 shadow-xl p-2 relative animate-in fade-in zoom-in-95 duration-150">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {/* Where / Destination */}
            <div
              onClick={() => setActivePanel('city')}
              className={`p-3 rounded-2xl cursor-pointer transition-colors ${
                activePanel === 'city' ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold block">
                Where
              </span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Search destinations (e.g. Lahore)"
                className="w-full bg-transparent text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none mt-0.5"
              />
            </div>

            {/* When / Dates */}
            <div
              onClick={() => setActivePanel('dates')}
              className={`p-3 rounded-2xl cursor-pointer transition-colors ${
                activePanel === 'dates' ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold block">
                Dates
              </span>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800 mt-0.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="truncate">
                  {checkIn && checkOut
                    ? `${checkIn} → ${checkOut}`
                    : 'Select check-in & check-out'}
                </span>
              </div>
            </div>

            {/* Who / Guests + Search CTA */}
            <div
              className={`p-2 pl-3 rounded-2xl flex items-center justify-between transition-colors ${
                activePanel === 'guests' ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <div
                onClick={() => setActivePanel('guests')}
                className="cursor-pointer flex-1"
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold block">
                  Who
                </span>
                <span className="text-xs font-medium text-slate-800 block mt-0.5">
                  {totalGuests} Guest{totalGuests > 1 ? 's' : ''}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSearch}
                className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-md shadow-emerald-900/25 transition-all cursor-pointer shrink-0 active:scale-95"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </div>
          </div>

          {/* Popover Dropdown Panels */}
          {activePanel === 'city' && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-emerald-100 p-4 shadow-xl z-50">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block mb-2.5">
                Popular Destinations
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {availableCities.map((c, idx) => {
                  const cityName = (c as any).city || c.name || `city-${idx}`;
                  return (
                    <button
                      key={cityName}
                      type="button"
                      onClick={() => {
                        setCity(cityName);
                        setActivePanel('dates');
                      }}
                      className="p-2.5 rounded-xl border border-slate-100 hover:border-emerald-300 hover:bg-emerald-50/40 text-left transition-all cursor-pointer flex items-center gap-2"
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-100/70 text-emerald-800 flex items-center justify-center shrink-0">
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-semibold text-xs text-slate-800 block">{cityName}</span>
                        <span className="text-[10px] text-slate-400 block">{c.count} hotels</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activePanel === 'dates' && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-emerald-100 p-4 shadow-xl z-50">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block mb-3">
                Select Stay Dates
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Check-in Date
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Check-out Date
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {activePanel === 'guests' && (
            <div className="absolute right-0 sm:w-80 top-full mt-2 bg-white rounded-2xl border border-emerald-100 p-5 shadow-xl z-50 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">Adults</span>
                  <span className="text-[10px] text-slate-400 block">Ages 13 or above</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={adults <= 1}
                    onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:border-emerald-600 disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono text-xs font-semibold w-4 text-center text-slate-900">
                    {adults}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdults((prev) => prev + 1)}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:border-emerald-600 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">Children</span>
                  <span className="text-[10px] text-slate-400 block">Ages 0 to 12</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={children <= 0}
                    onClick={() => setChildren((prev) => Math.max(0, prev - 1))}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:border-emerald-600 disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono text-xs font-semibold w-4 text-center text-slate-900">
                    {children}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChildren((prev) => prev + 1)}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:border-emerald-600 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
