import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Hotel, Users, Layers, ArrowUpRight, Plus } from 'lucide-react';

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
  status: string;
  contactEmail: string;
  country: string;
  createdAt: string;
  primaryAdminUserId?: {
    fullName: string;
    email: string;
    status: string;
  };
}

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [hotels, setHotels] = useState<HotelTenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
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
    loadData();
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
      {/* Top Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-stone-400">Platform Control</span>
          <h1 className="text-3xl font-serif font-normal text-stone-900 mt-1">Tenant Overview</h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 shadow-sm">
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

      {/* Tenants Table */}
      <div className="bg-white border border-stone-200/80 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <h2 className="text-base font-serif font-medium text-stone-900">Registered Hotel Tenants</h2>
          <span className="text-xs font-mono text-stone-400">{hotels.length} Tenants Active</span>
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
              {hotels.map((hotel) => (
                <tr key={hotel._id} className="hover:bg-stone-50/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-stone-900">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-stone-100 text-stone-700 font-serif flex items-center justify-center font-bold text-xs">
                        {hotel.name[0]}
                      </div>
                      <span>{hotel.name}</span>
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
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      {hotel.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-stone-500">{hotel.country}</td>
                  <td className="py-4 px-6 text-right">
                    <button className="text-stone-400 hover:text-stone-900 font-medium inline-flex items-center gap-1 transition-colors">
                      <span>Inspect</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
