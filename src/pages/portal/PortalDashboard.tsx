import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Building2, ShieldCheck, CheckCircle2, BedDouble, ArrowUpRight, Sparkles, MapPin } from 'lucide-react';

interface HotelData {
  _id: string;
  name: string;
  slug: string;
  contactEmail: string;
  contactPhone: string;
  country: string;
  currency: string;
  timezone: string;
  status: string;
}

interface PropertyData {
  _id: string;
  name: string;
  slug: string;
  city: string;
  country: string;
  status: string;
  description: string;
}

export const PortalDashboard: React.FC = () => {
  const [hotel, setHotel] = useState<HotelData | null>(null);
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadPortalData() {
      try {
        const [hotelRes, propsRes] = await Promise.all([
          api.get('/portal/hotel/me'),
          api.get('/portal/properties'),
        ]);
        setHotel(hotelRes.data.data.hotel);
        setProperties(propsRes.data.data.properties);
      } catch (err) {
        console.error('Failed to load hotel portal data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadPortalData();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-6 h-6 border-2 border-stone-300 border-t-stone-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Hero */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-100">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-stone-400">Hotel Workspace</span>
          <h1 className="text-3xl sm:text-4xl font-serif font-normal text-stone-900 mt-1">
            {hotel?.name}
          </h1>
          <p className="text-stone-500 text-xs mt-1">
            Managing properties, inventory, and natural-language AI assistance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/60 text-emerald-800 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Strict Tenant Isolation Verified</span>
          </div>
        </div>
      </div>

      {/* Hotel Baseline Metadata Card */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Status</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            {hotel?.status}
          </span>
        </div>

        <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Contact Email</span>
          <span className="text-sm font-medium text-stone-900">{hotel?.contactEmail}</span>
        </div>

        <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Currency & Region</span>
          <span className="text-sm font-medium text-stone-900">{hotel?.currency} ({hotel?.country})</span>
        </div>

        <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Timezone</span>
          <span className="text-sm font-medium text-stone-900">{hotel?.timezone}</span>
        </div>
      </div>

      {/* Properties Section */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-serif text-stone-900 font-medium">Your Properties</h2>
            <p className="text-xs text-stone-500 mt-0.5">Physical properties configured under this hotel account.</p>
          </div>
          <span className="text-xs font-mono text-stone-400">{properties.length} Property Configured</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {properties.map((prop) => (
            <div
              key={prop._id}
              className="p-5 rounded-xl border border-stone-200/80 hover:border-stone-400 hover:bg-stone-50/40 transition-all group"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-700">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-stone-900 group-hover:text-stone-900">{prop.name}</h3>
                    <div className="flex items-center gap-1 text-[11px] text-stone-400 font-mono">
                      <MapPin className="w-3 h-3" />
                      <span>{prop.city}, {prop.country}</span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-stone-100 text-stone-700 border border-stone-200">
                  {prop.status}
                </span>
              </div>

              <p className="text-xs text-stone-500 line-clamp-2 mb-4 font-light">
                {prop.description || 'No description entered yet.'}
              </p>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="text-[11px] font-mono text-stone-400">/{prop.slug}</span>
                <span className="text-stone-900 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  <span>Manage Catalog</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-stone-400" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Onboarding Checklist for Phase 2 readiness */}
      <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-6">
        <h3 className="text-sm font-serif font-medium text-stone-900 mb-1">Platform Setup Checklist</h3>
        <p className="text-xs text-stone-500 mb-4 font-light">Milestones to publish your hotel to the marketplace.</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-white border border-stone-200/60 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-medium text-stone-900 block">Tenant & Auth Ready</span>
              <span className="text-[11px] text-stone-400 block">Workspace isolated & secured</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200/60 flex items-start gap-3 opacity-60">
            <BedDouble className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-medium text-stone-900 block">Rooms & Amenities</span>
              <span className="text-[11px] text-stone-400 block">Phase 2 Catalog</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200/60 flex items-start gap-3 opacity-60">
            <Sparkles className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-medium text-stone-900 block">Pinecone RAG & Voice AI</span>
              <span className="text-[11px] text-stone-400 block">Phase 4 Agent Layer</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
