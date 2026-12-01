import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import {
  ArrowLeft,
  User,
  CreditCard,
  Building,
  Bed,
  CheckCircle,
  Mail,
  Phone,
  FileText,
  AlertCircle,
  Check,
  Star,
  Send,
  Printer,
} from 'lucide-react';

export const BookingDetailPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Editable fields
  const [internalNotes, setInternalNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<string>('UNPAID');
  const [paymentMethod, setPaymentMethod] = useState<string>('CASH');
  const [notesSaving, setNotesSaving] = useState(false);

  // Review reply
  const [replyText, setReplyText] = useState('');
  const [replySaving, setReplySaving] = useState(false);

  const fetchBooking = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/portal/bookings/${bookingId}`);
      const data = res.data.data.booking;
      setBooking(data);
      setInternalNotes(data.internalNotes || '');
      setPaymentStatus(data.paymentStatus || 'UNPAID');
      setPaymentMethod(data.paymentMethod || 'CASH');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (bookingId) fetchBooking();
  }, [bookingId]);

  // Actions
  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await api.post(`/portal/bookings/${bookingId}/confirm`);
      fetchBooking();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to approve');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecline = async () => {
    if (!confirm('Are you sure you want to decline this reservation request?')) return;
    setActionLoading(true);
    try {
      await api.post(`/portal/bookings/${bookingId}/decline`, { reason: 'Declined by hotel management' });
      fetchBooking();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to decline');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      await api.post(`/portal/bookings/${bookingId}/check-in`);
      fetchBooking();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to check in');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      await api.post(`/portal/bookings/${bookingId}/check-out`);
      fetchBooking();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to check out');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResendEmail = async () => {
    try {
      await api.post(`/portal/bookings/${bookingId}/send-confirmation`);
      alert('Confirmation email voucher resent to guest');
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to resend email');
    }
  };

  const handleSaveNotes = async () => {
    setNotesSaving(true);
    try {
      await api.patch(`/portal/bookings/${bookingId}`, {
        internalNotes,
        paymentStatus,
        paymentMethod,
      });
      alert('Booking details saved successfully');
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update booking');
    } finally {
      setNotesSaving(false);
    }
  };

  const handleReplyReview = async (reviewId: string) => {
    if (!replyText.trim()) return;
    setReplySaving(true);
    try {
      await api.post(`/portal/reviews/${reviewId}/reply`, { comment: replyText.trim() });
      fetchBooking();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to post reply');
    } finally {
      setReplySaving(false);
    }
  };

  if (loading) {
    return <div className="py-24 text-center text-xs text-slate-400">Loading booking details...</div>;
  }

  if (error || !booking) {
    return (
      <div className="p-8 text-center text-xs text-rose-600 space-y-3">
        <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
        <p>{error || 'Reservation not found'}</p>
        <button
          onClick={() => navigate('/portal/reservations')}
          className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          Back to Reservations
        </button>
      </div>
    );
  }

  const review = booking.reviewId;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/portal/reservations')}
          className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Reservations</span>
        </button>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-50 transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Folio</span>
          </button>
          <button
            onClick={handleResendEmail}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-50 transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email Voucher</span>
          </button>
        </div>
      </div>

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xl font-bold font-mono text-emerald-800 tracking-tight">
              {booking.bookingReference}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-semibold bg-slate-100 text-slate-700">
              Source: {booking.source}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Booked on {new Date(booking.createdAt).toLocaleString()} · {booking.nights} night(s)
          </p>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center space-x-2">
          {booking.status === 'PENDING' && (
            <>
              <button
                disabled={actionLoading}
                onClick={handleApprove}
                className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Approve Reservation</span>
              </button>
              <button
                disabled={actionLoading}
                onClick={handleDecline}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium transition cursor-pointer"
              >
                Decline
              </button>
            </>
          )}

          {booking.status === 'CONFIRMED' && (
            <button
              disabled={actionLoading}
              onClick={handleCheckIn}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
            >
              <Bed className="w-4 h-4" />
              <span>Check In Guest</span>
            </button>
          )}

          {booking.status === 'CHECKED_IN' && (
            <button
              disabled={actionLoading}
              onClick={handleCheckOut}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Check Out Guest</span>
            </button>
          )}

          <div className="pl-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                booking.status === 'PENDING'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : booking.status === 'CONFIRMED'
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : booking.status === 'CHECKED_IN'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {booking.status}
            </span>
          </div>
        </div>
      </div>

      {/* Grid: Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: Guest Information */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-semibold text-sm border-b border-slate-100 pb-3">
            <User className="w-4 h-4 text-emerald-800" />
            <span>Guest Profile</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Full Name</span>
              <span className="font-semibold text-slate-900 text-sm">{booking.guest.fullName}</span>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Phone Number</span>
              <span className="font-mono text-slate-800 font-medium flex items-center space-x-1 mt-0.5">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{booking.guest.phone}</span>
              </span>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Email Address</span>
              <span className="text-slate-800 flex items-center space-x-1 mt-0.5">
                <Mail className="w-3 h-3 text-slate-400" />
                <span>{booking.guest.email}</span>
              </span>
            </div>

            {booking.guest.nationality && (
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Nationality</span>
                <span className="text-slate-800">{booking.guest.nationality}</span>
              </div>
            )}

            {booking.guest.identityDocument && (
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono">CNIC / Passport</span>
                <span className="font-mono text-slate-800 font-medium">{booking.guest.identityDocument}</span>
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Stay & Room Details */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-semibold text-sm border-b border-slate-100 pb-3">
            <Building className="w-4 h-4 text-emerald-800" />
            <span>Stay Specifications</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Property</span>
              <span className="font-semibold text-slate-900">{booking.propertyId?.name}</span>
              <div className="text-[11px] text-slate-400">
                {booking.propertyId?.address?.city}
                {booking.propertyId?.address?.country ? `, ${booking.propertyId.address.country}` : ''}
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Room Type</span>
              <span className="font-medium text-slate-900">{booking.roomTypeId?.name}</span>
              <div className="text-[11px] text-slate-500">
                {booking.rooms} room(s) · {booking.adults} adult(s), {booking.children} child
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Check-in</span>
                <span className="font-medium text-slate-800">
                  {new Date(booking.checkIn).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Check-out</span>
                <span className="font-medium text-slate-800">
                  {new Date(booking.checkOut).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {booking.specialRequests && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 mt-2">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">
                  Guest Special Requests
                </span>
                <p className="text-slate-700 italic">{booking.specialRequests}</p>
              </div>
            )}
          </div>
        </div>

        {/* Column 3: Billing & Payment */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-semibold text-sm border-b border-slate-100 pb-3">
            <CreditCard className="w-4 h-4 text-emerald-800" />
            <span>Pricing & Billing</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Room Rate</span>
              <span className="font-mono">{booking.pricing.currency || 'PKR'} {booking.pricing.ratePerNight?.toLocaleString()} / night</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Subtotal ({booking.nights} nights)</span>
              <span className="font-mono">{booking.pricing.currency || 'PKR'} {booking.pricing.roomTotal?.toLocaleString()}</span>
            </div>
            {Boolean(booking.pricing.discount && booking.pricing.discount > 0) && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount</span>
                <span className="font-mono">- {booking.pricing.currency || 'PKR'} {booking.pricing.discount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Taxes ({Math.round((booking.pricing.taxRate ?? 0.16) * 100)}% GST)</span>
              <span className="font-mono">+ {booking.pricing.currency || 'PKR'} {booking.pricing.taxes?.toLocaleString()}</span>
            </div>

            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
              <span>Total Amount</span>
              <span className="font-mono text-emerald-800">
                {booking.pricing.currency} {booking.pricing.totalAmount?.toLocaleString()}
              </span>
            </div>

            {/* Payment Controls */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-medium"
                >
                  <option value="PAID">Paid in Full</option>
                  <option value="PARTIALLY_PAID">Partially Paid</option>
                  <option value="UNPAID">Unpaid</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-medium"
                >
                  <option value="CASH">Cash at Front Desk</option>
                  <option value="CARD_ON_ARRIVAL">Card on Arrival</option>
                  <option value="ONLINE">Online Payment</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="COMPLIMENTARY">Complimentary</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Internal Notes Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-slate-900 font-semibold text-sm">
            <FileText className="w-4 h-4 text-emerald-800" />
            <span>Internal Staff Notes & Folio Comments</span>
          </div>
          <button
            onClick={handleSaveNotes}
            disabled={notesSaving}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            {notesSaving ? 'Saving...' : 'Save Updates'}
          </button>
        </div>
        <textarea
          rows={3}
          placeholder="Add operational notes for front desk, housekeeping, or billing..."
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:border-emerald-600 bg-slate-50/50"
        />
      </div>

      {/* Guest Review (If completed stay review exists) */}
      {review && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-amber-50 rounded-xl text-amber-600">
                <Star className="w-5 h-5 fill-amber-400" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Verified Guest Review</h3>
                <p className="text-xs text-slate-400">Submitted by {review.guestName} after completed stay</p>
              </div>
            </div>
            <div className="flex items-center space-x-1 text-sm font-bold text-slate-900">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{review.overallRating.toFixed(1)} / 5.0</span>
            </div>
          </div>

          {/* 6 Category Scores */}
          {review.categories && (
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-center py-2 bg-slate-50 rounded-xl">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Cleanliness</span>
                <span className="text-xs font-bold text-slate-800">{review.categories.cleanliness}★</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Accuracy</span>
                <span className="text-xs font-bold text-slate-800">{review.categories.accuracy}★</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Check-in</span>
                <span className="text-xs font-bold text-slate-800">{review.categories.checkIn}★</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Comm.</span>
                <span className="text-xs font-bold text-slate-800">{review.categories.communication}★</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Location</span>
                <span className="text-xs font-bold text-slate-800">{review.categories.location}★</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Value</span>
                <span className="text-xs font-bold text-slate-800">{review.categories.value}★</span>
              </div>
            </div>
          )}

          <p className="text-xs text-slate-700 leading-relaxed font-serif text-[13px] bg-slate-50/50 p-4 rounded-xl border border-slate-100">
            "{review.comment}"
          </p>

          {/* Hotel Management Response */}
          {review.hotelReply ? (
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1 text-xs">
              <div className="font-semibold text-emerald-900 flex items-center justify-between">
                <span>Response from {review.hotelReply.repliedByName}</span>
                <span className="text-[10px] text-emerald-700 font-normal">
                  {new Date(review.hotelReply.repliedAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-emerald-800 text-[12px]">{review.hotelReply.comment}</p>
            </div>
          ) : (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700">Reply to Guest Publicly</label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  placeholder="Thank the guest or address their feedback..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleReplyReview(review._id)}
                  disabled={replySaving || !replyText.trim()}
                  className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{replySaving ? 'Posting...' : 'Post Reply'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
