import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import {
  Hotel,
  Users,
  Layers,
  ArrowUpRight,
  Plus,
  Search,
  BedDouble,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { OnboardWizard } from '../../components/admin/OnboardWizard';

interface ActivityItem {
  _id: string;
  actorId?: { fullName: string; email: string };
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

interface Stats {
  totalHotels: number;
  activeHotels?: number;
  suspendedHotels?: number;
  onboardingHotels?: number;
  totalUsers: number;
  totalProperties: number;
  publishedProperties?: number;
  totalRoomTypes?: number;
  platformStatus: string;
  recentActivity?: ActivityItem[];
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

const ACTION_LABELS: Record<string, string> = {
  HOTEL_CREATED: 'Hotel Created',
  HOTEL_UPDATED: 'Hotel Updated',
  STATUS_CHANGED: 'Status Changed',
  PASSWORD_RESET: 'Password Reset',
  ADMIN_EMAIL_CHANGED: 'Admin Email Changed',
  PROPERTY_CREATED: 'Property Created',
  PROPERTY_UPDATED: 'Property Updated',
  PROPERTY_ARCHIVED: 'Property Archived',
  PROPERTY_PUBLISHED: 'Property Published',
  PROPERTY_UNPUBLISHED: 'Property Unpublished',
  POLICY_UPDATED: 'Policy Updated',
  ROOM_TYPE_CREATED: 'Room Type Created',
  ROOM_TYPE_UPDATED: 'Room Type Updated',
  ROOM_TYPE_DEACTIVATED: 'Room Type Deactivated',
  PASSWORD_CHANGED: 'Password Changed',
  EMAIL_CHANGED: 'Email Changed',
};

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [hotels, setHotels] = useState<HotelTenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ONBOARDING' | 'SUSPENDED' | 'ARCHIVED'>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Onboard Wizard State
  const [isOnboardOpen, setIsOnboardOpen] = useState(false);

  async function loadData() {
    try {
      const [statsRes, hotelsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/hotels'),
      ]);
      setStats(statsRes.data.data);
      setHotels(hotelsRes.data.data.hotels);
    } catch (err) {
      console.error('Failed to load admin data:', err);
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
      // Reload stats to update active/suspended counts
      api.get('/admin/stats').then((res) => setStats(res.data.data));
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update hotel status');
    }
  };

  // Filter hotels based on search and status
  const filteredHotels = hotels.filter((h) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      h.name.toLowerCase().includes(q) ||
      h.slug.toLowerCase().includes(q) ||
      h.contactEmail.toLowerCase().includes(q) ||
      (h.primaryAdminUserId?.email && h.primaryAdminUserId.email.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'ALL' || h.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredHotels.length / pageSize));
  const paginatedHotels = filteredHotels.slice((page - 1) * pageSize, page * pageSize);

  const activeCount = hotels.filter((h) => h.status === 'ACTIVE').length;
  const onboardingCount = hotels.filter((h) => h.status === 'ONBOARDING').length;
  const suspendedCount = hotels.filter((h) => h.status === 'SUSPENDED').length;
  const archivedCount = hotels.filter((h) => h.status === 'ARCHIVED').length;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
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
          <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">Platform Control</span>
          <h1 className="text-2xl sm:text-3xl font-serif font-normal text-stone-900 mt-0.5">Tenant Overview</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsOnboardOpen(true)}
            className="px-3.5 py-2 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Onboard Hotel</span>
          </button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-[10px] uppercase tracking-wider font-mono">Total Hotels</span>
            <Hotel className="w-3.5 h-3.5 text-stone-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-stone-900 font-normal">{stats?.totalHotels ?? 0}</div>
          <span className="text-[11px] text-stone-500 mt-1 block">
            {stats?.activeHotels ?? activeCount} active · {stats?.onboardingHotels ?? onboardingCount} onboarding
          </span>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-[10px] uppercase tracking-wider font-mono">Total Users</span>
            <Users className="w-3.5 h-3.5 text-stone-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-stone-900 font-normal">{stats?.totalUsers ?? 0}</div>
          <span className="text-[11px] text-stone-500 mt-1 block">Administrators and staff</span>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-[10px] uppercase tracking-wider font-mono">Properties</span>
            <Layers className="w-3.5 h-3.5 text-stone-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-stone-900 font-normal">{stats?.totalProperties ?? 0}</div>
          <span className="text-[11px] text-stone-500 mt-1 block">
            {stats?.publishedProperties ?? 0} published across tenants
          </span>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-[10px] uppercase tracking-wider font-mono">Room Types</span>
            <BedDouble className="w-3.5 h-3.5 text-stone-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-stone-900 font-normal">{stats?.totalRoomTypes ?? 0}</div>
          <span className="text-[11px] text-stone-500 mt-1 block">Active catalog entries</span>
        </div>
      </div>

      {/* Tenants Table Section */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
        {/* Table Header Controls */}
        <div className="px-5 py-3.5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {(
              [
                { key: 'ALL', label: 'All', count: hotels.length },
                { key: 'ACTIVE', label: 'Active', count: activeCount },
                { key: 'ONBOARDING', label: 'Onboarding', count: onboardingCount },
                { key: 'SUSPENDED', label: 'Suspended', count: suspendedCount },
                { key: 'ARCHIVED', label: 'Archived', count: archivedCount },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === tab.key
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-500 hover:text-stone-800 hover:bg-stone-100'
                }`}
              >
                {tab.label} <span className="text-[10px] opacity-70">({tab.count})</span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by name, slug, email..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white text-stone-900 placeholder:text-stone-400"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50/80 border-b border-stone-200 text-stone-500 uppercase font-mono tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-5 font-medium">Hotel Name</th>
                <th className="py-3 px-5 font-medium">Slug</th>
                <th className="py-3 px-5 font-medium">Primary Admin</th>
                <th className="py-3 px-5 font-medium">Status</th>
                <th className="py-3 px-5 font-medium">Region</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-700">
              {paginatedHotels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-stone-400">
                    No hotel accounts found matching your criteria.
                  </td>
                </tr>
              ) : (
                paginatedHotels.map((hotel) => (
                  <tr key={hotel._id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-stone-900">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-md bg-stone-100 text-stone-800 font-serif flex items-center justify-center font-medium text-xs border border-stone-200/60">
                          {hotel.name[0]}
                        </div>
                        <div>
                          <span className="block font-medium text-stone-900">{hotel.name}</span>
                          <span className="text-[10px] text-stone-400 font-mono">{hotel.contactEmail}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-stone-400 text-[11px]">/{hotel.slug}</td>
                    <td className="py-3.5 px-5">
                      <span className="block font-medium text-stone-800">
                        {hotel.primaryAdminUserId?.fullName || 'Unassigned'}
                      </span>
                      <span className="block text-[10px] text-stone-400 font-mono">
                        {hotel.primaryAdminUserId?.email}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">
                      <select
                        value={hotel.status}
                        onChange={(e) => handleStatusChange(hotel._id, e.target.value)}
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md border focus:outline-none cursor-pointer ${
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
                    <td className="py-3.5 px-5 text-stone-500">{hotel.country}</td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        onClick={() => navigate(`/admin/hotels/${hotel._id}`)}
                        className="text-stone-600 hover:text-stone-900 font-medium inline-flex items-center gap-1 transition-colors px-2.5 py-1 rounded-md hover:bg-stone-100 cursor-pointer text-xs"
                      >
                        <span>Manage</span>
                        <ArrowUpRight className="w-3 h-3 text-stone-400" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
            <span>
              Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredHotels.length)} of {filteredHotels.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1 rounded-md hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono text-[11px]">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1 rounded-md hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recent Platform Activity Section */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-stone-200">
            <h2 className="text-sm font-medium text-stone-900">Recent Platform Activity</h2>
            <span className="text-[11px] font-mono text-stone-400">Audit trail of administrative actions</span>
          </div>
          <div className="divide-y divide-stone-100">
            {stats.recentActivity.slice(0, 8).map((act) => (
              <div key={act._id} className="px-5 py-2.5 flex items-center justify-between text-xs hover:bg-stone-50/50 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-stone-400"></span>
                  <div>
                    <span className="font-medium text-stone-900">
                      {ACTION_LABELS[act.action] || act.action}
                    </span>
                    <span className="text-stone-400 ml-1.5 font-mono text-[10px]">
                      ({act.targetType})
                    </span>
                    <span className="text-stone-500 ml-2 text-[11px]">
                      by {act.actorId?.fullName || 'System'}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-stone-400">
                  {formatDate(act.createdAt)} {formatTime(act.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Onboard Wizard Modal */}
      <OnboardWizard
        isOpen={isOnboardOpen}
        onClose={() => setIsOnboardOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
};
