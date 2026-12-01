import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ReviewModal } from '../../components/marketplace/ReviewModal';
import {
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertCircle,
  Star,
  FileText,
} from 'lucide-react';

interface GuestBookingItem {
  _id: string;
  bookingReference: string;
  propertyId: { _id: string; name: string; slug: string; coverImage?: string; address: { city: string } };
  roomTypeId: { _id: string; name: string; category: string };
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms: number;
  adults: number;
  children: number;
  pricing: {
    totalAmount: number;
    currency: string;
    ratePerNight: number;
  };
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  paymentStatus: string;
  hasReview?: boolean;
  createdAt: string;
}

export const GuestBookingsPage: React.FC = () => {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<GuestBookingItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Review Modal State
  const [reviewModalData, setReviewModalData] = useState<{
    isOpen: boolean;
    bookingId: string;
    propertyName: string;
    roomTypeName?: string;
  }>({
    isOpen: false,
    bookingId: '',
    propertyName: '',
  });

  const fetchBookings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get('/guest/bookings');
      setBookings(res.data.data.bookings || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load your reservations');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      navigate('/');
      return;
    }
    fetchBookings();
  }, [user, isAuthLoading, navigate]);

  const handleCancelBooking = async (bookingId: string, reference: string) => {
    if (!window.confirm(`Are you sure you want to cancel reservation ${reference}?`)) return;
    try {
      await api.post(`/guest/bookings/${bookingId}/cancel`, {
        reason: 'Cancelled by guest via online account',
      });
      fetchBookings();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  if (isAuthLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 text-center">
        <div className="w-8 h-8 border-2 border-emerald-300 border-t-emerald-800 rounded-full animate-spin mx-auto mb-3" />
        <span className="text-xs uppercase tracking-widest text-slate-500 font-medium">Checking reservation credentials...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-emerald-100">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
            GUEST PORTAL
          </span>
          <h1 className="text-2xl font-serif text-slate-900 font-medium mt-0.5">
            My Reservations & Trips
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track hotel confirmation status, download vouchers, and review verified stays.
          </p>
        </div>

        <Link
          to="/"
          className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
        >
          Explore More Hotels
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Bookings List */}
      {isLoading ? (
        <div className="py-20 text-center text-xs text-slate-400 bg-white rounded-3xl border border-emerald-100">
          <div className="w-6 h-6 border-2 border-emerald-200 border-t-emerald-800 rounded-full animate-spin mx-auto mb-2" />
          Loading your reservations...
        </div>
      ) : bookings.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-emerald-100/80 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
            <CalendarDays className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-lg text-slate-900 font-medium">No Reservations Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You haven't requested any hotel stays. Browse our verified luxury properties and plan your next getaway.
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-semibold hover:bg-emerald-900 transition-colors cursor-pointer mt-2"
          >
            Start Exploring
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((b) => {
            const isPending = b.status === 'PENDING';
            const isConfirmed = b.status === 'CONFIRMED';
            const isStayFinished = b.status === 'CHECKED_OUT' || b.status === 'COMPLETED';
            const canCancel = isPending || isConfirmed;

            return (
              <div
                key={b._id}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs hover:border-emerald-200 transition-all space-y-5"
              >
                {/* Top Row: Reference, Status Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-800 font-serif font-bold text-sm flex items-center justify-center border border-emerald-200 shrink-0">
                      {b.propertyId?.name ? b.propertyId.name[0] : 'H'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-serif text-base font-semibold text-slate-900">
                          {b.propertyId?.name || 'Hotel'}
                        </h3>
                        <span className="font-mono text-xs text-slate-400">
                          ({b.bookingReference})
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {b.propertyId?.address?.city || 'City'} · Booked on{' '}
                        {new Date(b.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div>
                    {isPending && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Awaiting Hotel Confirmation</span>
                      </div>
                    )}
                    {isConfirmed && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Confirmed & Ready</span>
                      </div>
                    )}
                    {b.status === 'CHECKED_IN' && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                        <span>Currently Checked In</span>
                      </div>
                    )}
                    {isStayFinished && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-slate-100 text-slate-700">
                        <span>Stay Completed</span>
                      </div>
                    )}
                    {b.status === 'CANCELLED' && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                        <span>Cancelled</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Middle Grid: Specs & Dates */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">
                      Check-In Date
                    </span>
                    <span className="font-semibold text-slate-900 mt-0.5 block">
                      {new Date(b.checkIn).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">
                      Check-Out Date
                    </span>
                    <span className="font-semibold text-slate-900 mt-0.5 block">
                      {new Date(b.checkOut).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">
                      Room & Guests
                    </span>
                    <span className="text-slate-800 mt-0.5 block truncate">
                      {b.roomTypeId?.name || 'Standard'} ({b.nights}n · {b.adults}A)
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">
                      Total Amount
                    </span>
                    <span className="font-mono font-bold text-sm text-slate-900 mt-0.5 block">
                      {b.pricing?.currency || 'PKR'} {b.pricing?.totalAmount?.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Status Guidance Banner */}
                {isPending && (
                  <div className="p-3.5 bg-amber-50/60 rounded-2xl border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      Your reservation request has been submitted to the front desk at <strong>{b.propertyId?.name}</strong>. The hotel administration will review and confirm your booking. Once confirmed, you will be able to access your confirmed voucher.
                    </p>
                  </div>
                )}

                {/* Bottom Action Buttons */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* View Confirmed Voucher Button (Available if Confirmed or Later) */}
                    {(isConfirmed || b.status === 'CHECKED_IN' || isStayFinished) && (
                      <Link
                        to={`/guest/bookings/${b._id}/voucher`}
                        className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Confirmed Voucher</span>
                      </Link>
                    )}

                    {/* ★ Verified Review Button (Only after checkout/completed!) */}
                    {isStayFinished && (
                      b.hasReview ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold font-mono">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Review Submitted ★</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setReviewModalData({
                              isOpen: true,
                              bookingId: b._id,
                              propertyName: b.propertyId?.name || 'Hotel',
                              roomTypeName: b.roomTypeId?.name,
                            })
                          }
                          className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 fill-white" />
                          <span>Write a Verified Review</span>
                        </button>
                      )
                    )}
                  </div>

                  {/* Cancel Button */}
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => handleCancelBooking(b._id, b.bookingReference)}
                      className="text-xs text-rose-600 hover:text-rose-800 font-medium hover:underline cursor-pointer"
                    >
                      Cancel Reservation
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Verified Review Modal */}
      <ReviewModal
        isOpen={reviewModalData.isOpen}
        onClose={() => setReviewModalData((prev) => ({ ...prev, isOpen: false }))}
        bookingId={reviewModalData.bookingId}
        propertyName={reviewModalData.propertyName}
        roomTypeName={reviewModalData.roomTypeName}
        onSuccess={() => {
          fetchBookings();
        }}
      />
    </div>
  );
};
