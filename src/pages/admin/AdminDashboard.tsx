import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import {
  Hotel,
  Users,
  Layers,
  ArrowUpRight,
  Plus,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Building2,
  KeyRound
} from 'lucide-react';

interface Stats {
  totalHotels: number;
  totalUsers: number;
  totalProperties: number;
  platformStatus: string;
}

interface HotelTenant {
  _id: string;
  name: string;
  slug: string;
  status: 'ONBOARDING' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  contactEmail: string;
  contactPhone?: string;
  country: string;
  currency: string;
  timezone: string;
  createdAt: string;
  primaryAdminUserId?: {
    _id: string;
    fullName: string;
    email: string;
    status: string;
    role: string;
    createdAt?: string;
  };
}

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [hotels, setHotels] = useState<HotelTenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Onboard Modal State
  const [isOnboardOpen, setIsOnboardOpen] = useState(false);
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [onboardError, setOnboardError] = useState<string | null>(null);
  const [onboardSuccess, setOnboardSuccess] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    contactEmail: '',
    contactPhone: '',
    country: 'Pakistan',
    currency: 'PKR',
    timezone: 'Asia/Karachi',
    adminFullName: '',
    adminEmail: '',
    adminPassword: '',
  });

  // Inspect Modal State
  const [selectedHotel, setSelectedHotel] = useState<HotelTenant | null>(null);

  async function loadData() {
    try {
      const [statsRes, hotelsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/hotels'),
      ]);
      setStats(statsRes.data.data);
      setHotels(hotelsRes.data.data.hotels);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (hotelId: string, newStatus: string) => {
    try {
      await api.patch(`/admin/hotels/${hotelId}/status`, { status: newStatus });
      setHotels((prev) =>
        prev.map((h) => (h._id === hotelId ? { ...h, status: newStatus as any } : h))
      );
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update hotel status');
    }
  };

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsOnboarding(true);
    setOnboardError(null);

    try {
      const res = await api.post('/admin/hotels', formData);
      setOnboardSuccess(`Hotel "${res.data.data.hotel.name}" onboarded successfully!`);
      setFormData({
        name: '',
        contactEmail: '',
        contactPhone: '',
        country: 'Pakistan',
        currency: 'PKR',
        timezone: 'Asia/Karachi',
        adminFullName: '',
        adminEmail: '',
        adminPassword: '',
      });
      await loadData();
      setTimeout(() => {
        setIsOnboardOpen(false);
        setOnboardSuccess(null);
      }, 1500);
    } catch (err: any) {
      setOnboardError(err.response?.data?.error?.message || 'Failed to onboard hotel');
    } finally {
      setIsOnboarding(false);
    }
  };

  // Filter hotels based on search
  const filteredHotels = hotels.filter((h) => {
    const q = searchQuery.toLowerCase();
    return (
      h.name.toLowerCase().includes(q) ||
      h.slug.toLowerCase().includes(q) ||
      h.contactEmail.toLowerCase().includes(q) ||
      (h.primaryAdminUserId?.email && h.primaryAdminUserId.email.toLowerCase().includes(q))
    );
  });

  const getSlugPreview = (name: string) => {
    return (
      name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-') || 'hotel-slug-preview'
    );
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
      {/* Top Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-stone-400">Platform Control</span>
          <h1 className="text-3xl font-serif font-normal text-stone-900 mt-1">Tenant Overview</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsOnboardOpen(true)}
            className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 shadow-sm active:scale-[0.99]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Onboard Hotel</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
          <div className="flex items-center justify-between text-stone-400 mb-3">
            <span className="text-xs uppercase tracking-wider font-mono">Total Hotels</span>
            <Hotel className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-3xl font-serif text-stone-900 font-semibold">{stats?.totalHotels ?? 0}</div>
          <span className="text-xs text-stone-400 mt-1 block">Active tenant accounts</span>
        </div>

        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
          <div className="flex items-center justify-between text-stone-400 mb-3">
            <span className="text-xs uppercase tracking-wider font-mono">Total Users</span>
            <Users className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-3xl font-serif text-stone-900 font-semibold">{stats?.totalUsers ?? 0}</div>
          <span className="text-xs text-stone-400 mt-1 block">Registered admins & staff</span>
        </div>

        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
          <div className="flex items-center justify-between text-stone-400 mb-3">
            <span className="text-xs uppercase tracking-wider font-mono">Properties</span>
            <Layers className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-3xl font-serif text-stone-900 font-semibold">{stats?.totalProperties ?? 0}</div>
          <span className="text-xs text-stone-400 mt-1 block">Live catalog entries</span>
        </div>
      </div>

      {/* Tenants Table Section */}
      <div className="bg-white border border-stone-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="px-6 py-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-serif font-medium text-stone-900">Registered Hotel Tenants</h2>
            <span className="text-xs font-mono text-stone-400">{filteredHotels.length} Tenants Listed</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, slug, email..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900 bg-stone-50/40 text-stone-900 placeholder:text-stone-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50/60 border-b border-stone-100 text-stone-400 uppercase font-mono tracking-wider">
              <tr>
                <th className="py-3 px-6 font-medium">Hotel Name</th>
                <th className="py-3 px-6 font-medium">Slug / ID</th>
                <th className="py-3 px-6 font-medium">Primary Admin</th>
                <th className="py-3 px-6 font-medium">Status</th>
                <th className="py-3 px-6 font-medium">Country</th>
                <th className="py-3 px-6 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-700">
              {filteredHotels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-stone-400">
                    No hotel tenants found matching your search.
                  </td>
                </tr>
              ) : (
                filteredHotels.map((hotel) => (
                  <tr key={hotel._id} className="hover:bg-stone-50/40 transition-colors">
                    <td className="py-4 px-6 font-medium text-stone-900">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-stone-100 text-stone-800 font-serif flex items-center justify-center font-bold text-xs border border-stone-200/50">
                          {hotel.name[0]}
                        </div>
                        <div>
                          <span className="block font-medium">{hotel.name}</span>
                          <span className="text-[10px] text-stone-400 font-mono">{hotel.contactEmail}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-mono text-stone-400 text-[11px]">{hotel.slug}</td>
                    <td className="py-4 px-6">
                      <span className="block font-medium text-stone-800">
                        {hotel.primaryAdminUserId?.fullName || 'Unassigned'}
                      </span>
                      <span className="block text-[11px] text-stone-400 font-mono">
                        {hotel.primaryAdminUserId?.email}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <select
                        value={hotel.status}
                        onChange={(e) => handleStatusChange(hotel._id, e.target.value)}
                        className={`text-[11px] font-medium px-2.5 py-1 rounded-full border focus:outline-none cursor-pointer ${
                          hotel.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200/60'
                            : hotel.status === 'SUSPENDED'
                            ? 'bg-rose-50 text-rose-800 border-rose-200/60'
                            : 'bg-amber-50 text-amber-800 border-amber-200/60'
                        }`}
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="ONBOARDING">ONBOARDING</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </td>
                    <td className="py-4 px-6 text-stone-500">{hotel.country}</td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => setSelectedHotel(hotel)}
                        className="text-stone-500 hover:text-stone-900 font-medium inline-flex items-center gap-1 transition-colors px-2 py-1 rounded-md hover:bg-stone-100"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-stone-400" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Onboard Hotel Modal */}
      {isOnboardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs">
          <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">Milestone A2</span>
                <h3 className="text-xl font-serif text-stone-900 font-medium">Onboard New Hotel</h3>
              </div>
              <button
                onClick={() => setIsOnboardOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {onboardError && (
              <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{onboardError}</span>
              </div>
            )}

            {onboardSuccess && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{onboardSuccess}</span>
              </div>
            )}

            <form onSubmit={handleOnboardSubmit} className="space-y-6">
              {/* Hotel Information Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-900 uppercase tracking-wider font-mono">
                  <Building2 className="w-3.5 h-3.5 text-stone-500" />
                  <span>Hotel Brand Details</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Hotel Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Pearl Continental Lahore"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
                  />
                  {formData.name && (
                    <span className="text-[10px] font-mono text-stone-400 block mt-1">
                      Slug: /{getSlugPreview(formData.name)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Contact Email *</label>
                    <input
                      type="email"
                      required
                      value={formData.contactEmail}
                      onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                      placeholder="contact@hotel.com"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Contact Phone</label>
                    <input
                      type="text"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      placeholder="+92 42 31234567"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">Country</label>
                    <input
                      type="text"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">Currency</label>
                    <input
                      type="text"
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">Timezone</label>
                    <input
                      type="text"
                      value={formData.timezone}
                      onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Primary Admin Credentials Section */}
              <div className="space-y-3 pt-3 border-t border-stone-100">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-900 uppercase tracking-wider font-mono">
                  <KeyRound className="w-3.5 h-3.5 text-stone-500" />
                  <span>Primary Hotel Administrator</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Admin Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.adminFullName}
                    onChange={(e) => setFormData({ ...formData, adminFullName: e.target.value })}
                    placeholder="e.g. Farhan Zaidi"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Admin Email *</label>
                    <input
                      type="email"
                      required
                      value={formData.adminEmail}
                      onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                      placeholder="admin@hotel.com"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Admin Password *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={formData.adminPassword}
                      onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOnboardOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-stone-600 text-xs font-medium hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isOnboarding}
                  className="px-5 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
                >
                  {isOnboarding ? (
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <span>Complete Onboarding</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Hotel Modal */}
      {selectedHotel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs">
          <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-lg shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-stone-900 text-white font-serif flex items-center justify-center font-bold text-base">
                  {selectedHotel.name[0]}
                </div>
                <div>
                  <h3 className="text-xl font-serif text-stone-900 font-medium leading-none">
                    {selectedHotel.name}
                  </h3>
                  <span className="text-[11px] font-mono text-stone-400 block mt-1">/{selectedHotel.slug}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedHotel(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-stone-50 p-4 rounded-xl space-y-2 border border-stone-200/60">
                <div className="flex justify-between">
                  <span className="text-stone-500 font-mono">Tenant ID:</span>
                  <span className="font-mono text-stone-900">{selectedHotel._id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Status:</span>
                  <span className="font-semibold text-stone-900">{selectedHotel.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Currency & Country:</span>
                  <span className="text-stone-900 font-medium">
                    {selectedHotel.currency} ({selectedHotel.country})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Timezone:</span>
                  <span className="text-stone-900">{selectedHotel.timezone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Created:</span>
                  <span className="text-stone-900">
                    {new Date(selectedHotel.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="border border-stone-200/60 p-4 rounded-xl space-y-2">
                <span className="text-stone-400 uppercase tracking-wider font-mono text-[10px] block font-semibold">
                  Primary Administrator
                </span>
                <div className="flex justify-between">
                  <span className="text-stone-500">Name:</span>
                  <span className="text-stone-900 font-medium">
                    {selectedHotel.primaryAdminUserId?.fullName || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Email:</span>
                  <span className="text-stone-900 font-mono">
                    {selectedHotel.primaryAdminUserId?.email || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Admin Status:</span>
                  <span className="text-emerald-700 font-medium">
                    {selectedHotel.primaryAdminUserId?.status || 'ACTIVE'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-5 mt-6 border-t border-stone-100 flex justify-end">
              <button
                onClick={() => setSelectedHotel(null)}
                className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
