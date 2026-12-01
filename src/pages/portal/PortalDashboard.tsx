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
  const [revenueAnalytics, setRevenueAnalytics] = useState<{
    totalRevenue: number;
    totalBookings: number;
    adr: number;
  } | null>(null);
  const [occupancyAnalytics, setOccupancyAnalytics] = useState<{
    totalCapacity: number;
    occupiedRooms: number;
    occupancyRate: number;
  } | null>(null);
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
      const [hotelRes, propsRes, revRes, occRes] = await Promise.all([
        api.get('/portal/hotel/me'),
        api.get('/portal/properties'),
        api.get('/portal/analytics/revenue?period=30d').catch(() => null),
        api.get('/portal/analytics/occupancy').catch(() => null),
      ]);
      setHotel(hotelRes.data.data.hotel);
      setProperties(propsRes.data.data.properties);
      if (revRes?.data?.data) setRevenueAnalytics(revRes.data.data);
      if (occRes?.data?.data) setOccupancyAnalytics(occRes.data.data);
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
    <div className="space-y-6 text-slate-800">
      {/* Welcome Hero */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-100">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-700 font-bold">Hotel Workspace</span>
          <h1 className="text-2xl sm:text-3xl font-serif font-normal text-slate-900 mt-0.5">
            {hotel?.name}
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Property catalog, room inventory, policies, and guest operations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-semibold">TENANT ISOLATED</span>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-sm shadow-emerald-800/20 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Property</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Total Properties</span>
          <span className="text-2xl font-serif text-slate-900">{totalProps}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Configured sites</span>
        </div>
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-700 font-bold block mb-1">Published</span>
          <span className="text-2xl font-serif text-emerald-700">{publishedProps}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Active for guest bookings</span>
        </div>
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-amber-700 font-bold block mb-1">Drafts</span>
          <span className="text-2xl font-serif text-amber-700">{draftProps}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Pending catalog readiness</span>
        </div>
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Room Types</span>
          <span className="text-2xl font-serif text-slate-900">{totalRoomTypes}</span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Active inventory categories</span>
        </div>
      </div>

      {/* Live Revenue & Occupancy Analytics Row */}
      {(revenueAnalytics || occupancyAnalytics) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs">
            <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">
              30-Day Confirmed Revenue
            </span>
            <span className="text-2xl font-serif text-slate-900">
              {hotel?.currency || 'PKR'} {(revenueAnalytics?.totalRevenue || 0).toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              {revenueAnalytics?.totalBookings || 0} confirmed/active reservations
            </span>
          </div>
          <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs">
            <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">
              Average Daily Rate (ADR)
            </span>
            <span className="text-2xl font-serif text-slate-900">
              {hotel?.currency || 'PKR'} {(revenueAnalytics?.adr || 0).toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Across occupied nights</span>
          </div>
          <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs">
            <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">
              Live Occupancy Rate
            </span>
            <span className="text-2xl font-serif text-emerald-700">
              {occupancyAnalytics?.occupancyRate ?? 0}%
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              {occupancyAnalytics?.occupiedRooms ?? 0} of {occupancyAnalytics?.totalCapacity ?? 0} total units checked-in
            </span>
          </div>
        </div>
      )}

      {/* Hotel Baseline Metadata Bar */}
      <div className="bg-white border border-emerald-100/90 rounded-2xl p-4 sm:p-5 shadow-xs grid grid-cols-2 sm:grid-cols-5 gap-4 items-center">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Status</span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {hotel?.status}
          </span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Contact Email</span>
          <span className="text-xs font-semibold text-slate-900 block truncate">{hotel?.contactEmail}</span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Region & Currency</span>
          <span className="text-xs font-semibold text-slate-900 block">{hotel?.currency} ({hotel?.country})</span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Timezone</span>
          <span className="text-xs font-semibold text-slate-900 block">{hotel?.timezone}</span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Configuration</span>
          <Link
            to="/portal/settings"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
          >
            Edit Settings →
          </Link>
        </div>
      </div>

      {/* Properties Section */}
      <div className="bg-white border border-emerald-100/90 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-serif text-slate-900 font-semibold">Properties</h2>
            <p className="text-xs text-slate-500 mt-0.5">Physical locations configured under this hotel account.</p>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Property</span>
          </button>
        </div>

        {properties.length === 0 ? (
          <div className="p-10 text-center border border-dashed border-emerald-200 rounded-2xl bg-emerald-50/20">
            <h3 className="text-xs font-semibold text-slate-800 mb-1">No Properties Found</h3>
            <p className="text-xs text-slate-500 mb-4 max-w-sm mx-auto">
              You have not created any properties yet. Add your first property to configure room types and policies.
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 shadow-sm shadow-emerald-800/20 transition-all cursor-pointer"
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
                className="p-5 rounded-2xl border border-emerald-100 hover:border-emerald-300 hover:bg-emerald-50/20 transition-all group block shadow-xs"
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800 transition-colors">{prop.name}</h3>
                    <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                      {prop.city}, {prop.country}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                      prop.status === 'PUBLISHED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {prop.status}
                  </span>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                  {prop.description || 'No description entered yet. Click to configure room inventory and policies.'}
                </p>

                <div className="pt-3 border-t border-emerald-50 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/80 font-semibold">
                    {prop.roomCount !== undefined ? `${prop.roomCount} Room Type${prop.roomCount === 1 ? '' : 's'}` : `/${prop.slug}`}
                  </span>
                  <span className="text-emerald-700 font-semibold inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    <span>Manage Catalog</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-700" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Create Property */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-emerald-100 shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-100 mb-4">
              <div>
                <h3 className="text-lg font-serif text-slate-900 font-semibold">Create New Property</h3>
                <p className="text-xs text-slate-500 mt-0.5">Add a physical location under your hotel account.</p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateProperty} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Property Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. The Grand Heritage Lahore"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Property Type</label>
                  <select
                    value={form.propertyType}
                    onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 transition-all cursor-pointer"
                  >
                    <option value="HOTEL">Hotel</option>
                    <option value="RESORT">Resort</option>
                    <option value="BOUTIQUE">Boutique Hotel</option>
                    <option value="APARTMENT">Serviced Apartment</option>
                    <option value="VILLA">Luxury Villa</option>
                    <option value="LODGE">Alpine Lodge</option>
                    <option value="GLAMPING">Glamping Dome</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lahore"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    placeholder="e.g. 12 Mall Road"
                    value={form.street}
                    onChange={(e) => setForm({ ...form, street: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe the property, atmosphere, and guest experience..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white resize-none transition-all"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-emerald-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-sm shadow-emerald-800/20 active:scale-95"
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
