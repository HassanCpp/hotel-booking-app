import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { ManualBookingWizard } from '../../components/portal/ManualBookingWizard';
import {
  Calendar,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Bed,
  Percent,
  CheckCircle,
  Clock,
  Eye,
  RefreshCw,
  AlertCircle,
  Check,
  X,
} from 'lucide-react';

interface BookingItem {
  _id: string;
  bookingReference: string;
  guest: {
    fullName: string;
    email: string;
    phone: string;
  };
  propertyId: {
    _id: string;
    name: string;
    city: string;
  };
  roomTypeId: {
    _id: string;
    name: string;
    category: string;
  };
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms: number;
  pricing: {
    totalAmount: number;
    currency: string;
  };
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'REFUNDED';
  source: string;
  createdAt: string;
}

interface TodayOpsData {
  today: string;
  arrivalsCount: number;
  departuresCount: number;
  inHouseCount: number;
  occupancyRate: number;
  totalInventoryUnits: number;
  occupiedUnits: number;
}

export const ReservationsPage: React.FC = () => {
  const navigate = useNavigate();

  // State
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [todayOps, setTodayOps] = useState<TodayOpsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Filters
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  // Fetch reservations & today ops
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bookingsRes, opsRes] = await Promise.all([
        api.get('/portal/bookings', {
          params: {
            status: selectedStatus === 'ALL' ? undefined : selectedStatus,
            source: selectedSource === 'ALL' ? undefined : selectedSource,
            search: searchQuery.trim() || undefined,
            limit: 50,
          },
        }),
        api.get('/portal/bookings/today'),
      ]);

      setBookings(bookingsRes.data.data.bookings || []);
      setTodayOps(opsRes.data.data || null);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedStatus, selectedSource]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  // Quick Action Handlers
  const handleConfirmReservation = async (id: string) => {
    setActionLoading(id);
    try {
      await api.post(`/portal/bookings/${id}/confirm`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to confirm reservation');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeclineReservation = async (id: string) => {
    if (!confirm('Are you sure you want to decline this reservation request?')) return;
    setActionLoading(id);
    try {
      await api.post(`/portal/bookings/${id}/decline`, { reason: 'Declined by hotel staff' });
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to decline reservation');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckIn = async (id: string) => {
    setActionLoading(id);
    try {
      await api.post(`/portal/bookings/${id}/check-in`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to check in');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckOut = async (id: string) => {
    setActionLoading(id);
    try {
      await api.post(`/portal/bookings/${id}/check-out`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to check out');
    } finally {
      setActionLoading(null);
    }
  };

  // Badges
  const renderStatusBadge = (status: BookingItem['status']) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 flex items-center space-x-1 w-max">
            <Clock className="w-3 h-3 text-amber-600" />
            <span>Pending Approval</span>
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200 flex items-center space-x-1 w-max">
            <CheckCircle className="w-3 h-3 text-blue-600" />
            <span>Confirmed</span>
          </span>
        );
      case 'CHECKED_IN':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center space-x-1 w-max">
            <Bed className="w-3 h-3 text-emerald-600" />
            <span>In-House</span>
          </span>
        );
      case 'CHECKED_OUT':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 w-max">
            Checked Out
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200 w-max">
            Cancelled
          </span>
        );
      case 'NO_SHOW':
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-200 w-max">
            No-Show
          </span>
        );
      default:
        return <span className="px-2 py-0.5 text-xs text-slate-500">{status}</span>;
    }
  };

  const renderPaymentBadge = (status: BookingItem['paymentStatus']) => {
    switch (status) {
      case 'PAID':
        return <span className="text-[11px] font-medium text-emerald-700">● Paid</span>;
      case 'PARTIALLY_PAID':
        return <span className="text-[11px] font-medium text-amber-700">● Partial</span>;
      case 'UNPAID':
        return <span className="text-[11px] font-medium text-rose-600">● Unpaid</span>;
      default:
        return <span className="text-[11px] text-slate-400">{status}</span>;
    }
  };

  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Front Desk Operations
          </span>
          <h1 className="text-2xl font-serif font-bold text-slate-900 mt-1">Reservations & Bookings</h1>
          <p className="text-xs text-slate-500">
            Manage incoming guest requests, front desk walk-ins, and guest lifecycle.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchData}
            className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsWizardOpen(true)}
            className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Reservation</span>
          </button>
        </div>
      </div>

      {/* Today's Operational Snapshot Bar */}
      {todayOps && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div
            onClick={() => setSelectedStatus('CONFIRMED')}
            className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs hover:border-emerald-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">Arrivals Today</span>
              <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold font-serif text-slate-900">{todayOps.arrivalsCount}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Expected to check-in</div>
          </div>

          <div
            onClick={() => setSelectedStatus('CHECKED_IN')}
            className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs hover:border-emerald-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">In-House Now</span>
              <Bed className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold font-serif text-slate-900">{todayOps.inHouseCount}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Active rooms occupied</div>
          </div>

          <div
            onClick={() => setSelectedStatus('CHECKED_IN')}
            className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs hover:border-emerald-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">Departures Today</span>
              <ArrowUpRight className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-bold font-serif text-slate-900">{todayOps.departuresCount}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Scheduled check-outs</div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">Today's Occupancy</span>
              <Percent className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-2xl font-bold font-serif text-emerald-800">{todayOps.occupancyRate}%</div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {todayOps.occupiedUnits} of {todayOps.totalInventoryUnits} units occupied
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2">
        {/* Status Pills */}
        <div className="flex items-center space-x-1 overflow-x-auto pb-1 text-xs">
          {[
            { id: 'ALL', label: 'All Bookings' },
            { id: 'PENDING', label: 'Pending Approvals', badge: pendingCount },
            { id: 'CONFIRMED', label: 'Confirmed' },
            { id: 'CHECKED_IN', label: 'In-House' },
            { id: 'CHECKED_OUT', label: 'Completed' },
            { id: 'CANCELLED', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center space-x-1.5 ${
                selectedStatus === tab.id
                  ? 'bg-emerald-800 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {Boolean(tab.badge && tab.badge > 0) && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    selectedStatus === tab.id ? 'bg-amber-400 text-slate-900' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search & Source filter */}
        <div className="flex items-center space-x-2">
          <select
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none text-slate-700"
          >
            <option value="ALL">All Sources</option>
            <option value="MARKETPLACE">Marketplace</option>
            <option value="WALK_IN">Walk-in</option>
            <option value="PHONE">Phone</option>
            <option value="AGENT">Agent</option>
            <option value="CORPORATE">Corporate</option>
          </select>

          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search reference, guest, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-emerald-600 outline-none w-56"
            />
          </form>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading reservations...</div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-rose-600 flex flex-col items-center space-y-2">
            <AlertCircle className="w-6 h-6 text-rose-500" />
            <span>{error}</span>
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400 flex flex-col items-center space-y-2">
            <Calendar className="w-8 h-8 text-slate-300" />
            <p>No reservations found matching the selected filters.</p>
            <button
              onClick={() => setIsWizardOpen(true)}
              className="mt-2 text-emerald-800 font-semibold hover:underline"
            >
              + Create a new front desk booking
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-mono text-[10px]">
                <tr>
                  <th className="py-3 px-4">Booking Ref</th>
                  <th className="py-3 px-4">Guest</th>
                  <th className="py-3 px-4">Room & Property</th>
                  <th className="py-3 px-4">Stay Dates</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">
                      <button
                        onClick={() => navigate(`/portal/reservations/${b._id}`)}
                        className="hover:underline cursor-pointer"
                      >
                        {b.bookingReference}
                      </button>
                      <div className="text-[10px] text-slate-400 font-normal">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{b.guest.fullName}</div>
                      <div className="text-[11px] text-slate-500">{b.guest.phone}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{b.roomTypeId?.name || 'Room'}</div>
                      <div className="text-[11px] text-slate-400">{b.propertyId?.name}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-700">
                        {new Date(b.checkIn).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} –{' '}
                        {new Date(b.checkOut).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {b.nights} night(s) · {b.rooms} room
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      <div className="font-bold text-slate-900">
                        {b.pricing.currency} {b.pricing.totalAmount.toLocaleString()}
                      </div>
                      <div>{renderPaymentBadge(b.paymentStatus)}</div>
                    </td>

                    <td className="py-3 px-4">{renderStatusBadge(b.status)}</td>

                    <td className="py-3 px-4">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {b.source}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        {/* Approval Action for Pending Bookings */}
                        {b.status === 'PENDING' && (
                          <>
                            <button
                              disabled={actionLoading === b._id}
                              onClick={() => handleConfirmReservation(b._id)}
                              className="px-2 py-1 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center space-x-1"
                              title="Approve & Confirm Reservation"
                            >
                              <Check className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                            <button
                              disabled={actionLoading === b._id}
                              onClick={() => handleDeclineReservation(b._id)}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[11px] font-medium transition cursor-pointer"
                              title="Decline Reservation"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </>
                        )}

                        {/* Front Desk Check-in / Check-out */}
                        {b.status === 'CONFIRMED' && (
                          <button
                            disabled={actionLoading === b._id}
                            onClick={() => handleCheckIn(b._id)}
                            className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                          >
                            Check In
                          </button>
                        )}

                        {b.status === 'CHECKED_IN' && (
                          <button
                            disabled={actionLoading === b._id}
                            onClick={() => handleCheckOut(b._id)}
                            className="px-2.5 py-1 bg-slate-800 text-white hover:bg-slate-900 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                          >
                            Check Out
                          </button>
                        )}

                        {/* View Details */}
                        <button
                          onClick={() => navigate(`/portal/reservations/${b._id}`)}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Booking Wizard Modal */}
      <ManualBookingWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onSuccess={() => {
          fetchData();
        }}
      />
    </div>
  );
};
