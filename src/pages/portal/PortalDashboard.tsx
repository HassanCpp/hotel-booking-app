import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { ArrowUpRight, Plus, X } from 'lucide-react';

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

  const totalProps = properties.length;
  const publishedProps = properties.filter((p) => p.status === 'PUBLISHED').length;
  const draftProps = properties.filter((p) => p.status !== 'PUBLISHED').length;
  const totalRoomTypes = properties.reduce((acc, p) => acc + (p.roomCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Welcome Hero */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">Hotel Workspace</span>
          <h1 className="text-2xl sm:text-3xl font-serif font-normal text-stone-900 mt-0.5">
            {hotel?.name}
          </h1>
          <p className="text-stone-500 text-xs mt-0.5">
            Property catalog, room inventory, policies, and guest operations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-stone-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            <span>TENANT ISOLATED</span>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Property</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Total Properties</span>
          <span className="text-2xl font-serif text-stone-900">{totalProps}</span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Configured sites</span>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Published</span>
          <span className="text-2xl font-serif text-emerald-800">{publishedProps}</span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Active for guest bookings</span>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Drafts</span>
          <span className="text-2xl font-serif text-amber-800">{draftProps}</span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Pending catalog readiness</span>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Room Types</span>
          <span className="text-2xl font-serif text-stone-900">{totalRoomTypes}</span>
          <span className="text-[11px] text-stone-500 mt-0.5 block">Active inventory categories</span>
        </div>
      </div>

      {/* Hotel Baseline Metadata Bar (Flat, unified, not 4 separate cards) */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 shadow-xs grid grid-cols-2 sm:grid-cols-5 gap-4 items-center">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Status</span>
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/60">
            {hotel?.status}
          </span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Contact Email</span>
          <span className="text-xs font-medium text-stone-900 block truncate">{hotel?.contactEmail}</span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Region & Currency</span>
          <span className="text-xs font-medium text-stone-900 block">{hotel?.currency} ({hotel?.country})</span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Timezone</span>
          <span className="text-xs font-medium text-stone-900 block">{hotel?.timezone}</span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Configuration</span>
          <Link
            to="/portal/settings"
            className="text-xs font-medium text-stone-900 hover:text-stone-600 underline cursor-pointer"
          >
            Edit Settings →
          </Link>
        </div>
      </div>

      {/* Properties Section */}
      <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-serif text-stone-900 font-medium">Properties</h2>
            <p className="text-xs text-stone-500 mt-0.5">Physical locations configured under this hotel account.</p>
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
          <div className="p-10 text-center border border-dashed border-stone-200 rounded-lg bg-stone-50/50">
            <h3 className="text-xs font-medium text-stone-700 mb-1">No Properties Found</h3>
            <p className="text-xs text-stone-400 mb-3 max-w-sm mx-auto">
              You have not created any properties yet. Add your first property to configure room types and policies.
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-3.5 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Create Property
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {properties.map((prop) => (
              <Link
                key={prop._id}
                to={`/portal/properties/${prop._id}`}
                className="p-4 rounded-lg border border-stone-200 hover:border-stone-400 hover:bg-stone-50/40 transition-colors group block"
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <h3 className="text-sm font-medium text-stone-900">{prop.name}</h3>
                    <span className="text-[11px] text-stone-400 font-mono block mt-0.5">
                      {prop.city}, {prop.country}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                      prop.status === 'PUBLISHED'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200/60'
                        : 'bg-amber-50 text-amber-800 border-amber-200/60'
                    }`}
                  >
                    {prop.status}
                  </span>
                </div>

                <p className="text-xs text-stone-500 line-clamp-2 mb-3">
                  {prop.description || 'No description entered yet. Click to configure room inventory and policies.'}
                </p>

                <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-mono text-stone-400">
                    {prop.roomCount !== undefined ? `${prop.roomCount} Room Type${prop.roomCount === 1 ? '' : 's'}` : `/${prop.slug}`}
                  </span>
                  <span className="text-stone-900 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <span>Manage Catalog</span>
                    <ArrowUpRight className="w-3 h-3 text-stone-400" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Create Property */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/30 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-stone-200 shadow-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 mb-4">
              <div>
                <h3 className="text-lg font-serif text-stone-900 font-normal">Create New Property</h3>
                <p className="text-xs text-stone-500 mt-0.5">Add a physical location under your hotel account.</p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateProperty} className="space-y-4">
              <div>
                <label className="block text-[11px] font-medium text-stone-700 mb-1">Property Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. The Grand Heritage Lahore"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Property Type</label>
                  <select
                    value={form.propertyType}
                    onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-stone-900"
                  >
                    <option value="HOTEL">Hotel</option>
                    <option value="RESORT">Resort</option>
                    <option value="BOUTIQUE">Boutique Hotel</option>
                    <option value="APARTMENT">Serviced Apartment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lahore"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    placeholder="e.g. 12 Mall Road"
                    value={form.street}
                    onChange={(e) => setForm({ ...form, street: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-stone-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe the property, atmosphere, and guest experience..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 bg-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-3.5 py-1.5 border border-stone-200 hover:bg-stone-50 rounded-lg text-xs font-medium text-stone-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                >
                  {isSubmitting ? 'Creating...' : 'Create Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
