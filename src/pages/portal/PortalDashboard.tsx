import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { Building2, ShieldCheck, CheckCircle2, ArrowUpRight, Sparkles, MapPin, Plus, X } from 'lucide-react';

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
  roomCount?: number;
}

export const PortalDashboard: React.FC = () => {
  const [hotel, setHotel] = useState<HotelData | null>(null);
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Property Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    propertyType: 'HOTEL',
    city: '',
    street: '',
    country: 'Pakistan',
    description: '',
    contactEmail: '',
    contactPhone: '',
  });

  const loadPortalData = async () => {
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
  };

  useEffect(() => {
    loadPortalData();
  }, []);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setIsSubmitting(true);

    try {
      await api.post('/portal/properties', {
        name: form.name,
        propertyType: form.propertyType,
        description: form.description,
        address: {
          city: form.city,
          street: form.street || undefined,
          country: form.country || 'Pakistan',
        },
        contactEmail: form.contactEmail || undefined,
        contactPhone: form.contactPhone || undefined,
      });

      setIsCreateOpen(false);
      setForm({
        name: '',
        propertyType: 'HOTEL',
        city: '',
        street: '',
        country: 'Pakistan',
        description: '',
        contactEmail: '',
        contactPhone: '',
      });
      await loadPortalData();
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Failed to create property');
    } finally {
      setIsSubmitting(false);
    }
  };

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
            Managing properties, inventory, policies, and AI concierge agents.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-100 rounded-xl text-xs font-medium shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Property</span>
          </button>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/60 text-emerald-800 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Tenant Isolated</span>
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
            <p className="text-xs text-stone-500 mt-0.5">Configure room catalogs, policies, and publication readiness.</p>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="text-xs font-medium text-stone-900 hover:text-stone-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Property</span>
          </button>
        </div>

        {properties.length === 0 ? (
          <div className="p-12 text-center border border-dashed border-stone-200 rounded-2xl bg-stone-50/50">
            <Building2 className="w-8 h-8 text-stone-300 mx-auto mb-3" />
            <h3 className="text-sm font-medium text-stone-700 mb-1">No Properties Found</h3>
            <p className="text-xs text-stone-400 mb-4 max-w-sm mx-auto">
              You have not created any properties yet. Add your first property to configure room types and structured policies.
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2 bg-stone-900 text-stone-50 rounded-xl text-xs font-medium hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Create First Property
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {properties.map((prop) => (
              <Link
                key={prop._id}
                to={`/portal/properties/${prop._id}`}
                className="p-5 rounded-xl border border-stone-200/80 hover:border-stone-400 hover:bg-stone-50/50 transition-all group block"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-lg bg-stone-100 flex items-center justify-center text-stone-700">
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

                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                      prop.status === 'PUBLISHED'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200/60'
                        : 'bg-amber-50 text-amber-800 border-amber-200/60'
                    }`}
                  >
                    {prop.status}
                  </span>
                </div>

                <p className="text-xs text-stone-500 line-clamp-2 mb-4 font-light">
                  {prop.description || 'No description entered yet. Click to configure room inventory, policies, and amenities.'}
                </p>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-mono text-stone-400">
                    {prop.roomCount !== undefined ? `${prop.roomCount} Room Type${prop.roomCount === 1 ? '' : 's'}` : `/${prop.slug}`}
                  </span>
                  <span className="text-stone-900 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <span>Manage Catalog & Policies</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-stone-400" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Create Property */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div>
                <h3 className="text-lg font-serif font-medium text-stone-900">Create New Property</h3>
                <p className="text-xs text-stone-500 mt-0.5">Add a physical location under your hotel account.</p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateProperty} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Property Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. The Grand Heritage Lahore"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Property Type</label>
                  <select
                    value={form.propertyType}
                    onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  >
                    <option value="HOTEL">Hotel</option>
                    <option value="RESORT">Resort</option>
                    <option value="BOUTIQUE">Boutique Hotel</option>
                    <option value="APARTMENT">Serviced Apartment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lahore"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    placeholder="e.g. 12 Mall Road"
                    value={form.street}
                    onChange={(e) => setForm({ ...form, street: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe the atmosphere, architecture, and luxury experience..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-400 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 border border-stone-300 hover:bg-stone-100 rounded-xl text-xs font-medium text-stone-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition-colors cursor-pointer"
                >
                  {isSubmitting ? 'Creating...' : 'Create Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Onboarding Checklist for Phase readiness */}
      <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-6">
        <h3 className="text-sm font-serif font-medium text-stone-900 mb-1">Platform Architecture Progress</h3>
        <p className="text-xs text-stone-500 mb-4 font-light">Milestones to publish your hotel to the guest booking experience.</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-white border border-stone-200/60 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-medium text-stone-900 block">A1-A2 Foundation</span>
              <span className="text-[11px] text-stone-400 block">Tenant isolation & authentication</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200/60 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-medium text-stone-900 block">A3-A4 Content & Rooms</span>
              <span className="text-[11px] text-stone-400 block">Room catalog, policies & readiness</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200/60 flex items-start gap-3 opacity-60">
            <Sparkles className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-medium text-stone-900 block">Phase B Guest Showcase</span>
              <span className="text-[11px] text-stone-400 block">Public storefront & live booking</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
