import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  Building2,
  Printer,
  ArrowLeft,
  CheckCircle2,
  Clock,
  QrCode,
} from 'lucide-react';

export const GuestVoucherPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();

  const [booking, setBooking] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBooking = async () => {
      setIsLoading(true);
      try {
        const res = await api.get(`/guest/bookings/${bookingId}`);
        setBooking(res.data.data.booking);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load booking voucher');
      } finally {
        setIsLoading(false);
      }
    };
    fetchBooking();
  }, [bookingId]);

  if (isLoading) {
    return (
      <div className="py-20 text-center text-xs text-slate-400">
        <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-800 rounded-full animate-spin mx-auto mb-2" />
        Generating official guest voucher...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <h2 className="text-xl font-serif text-slate-900">Voucher Unavailable</h2>
        <p className="text-xs text-slate-500 mt-1">{error || 'Booking could not be loaded.'}</p>
        <Link
          to="/guest/bookings"
          className="inline-block mt-4 px-4 py-2 bg-emerald-800 text-white rounded-xl text-xs font-semibold"
        >
          Back to Reservations
        </Link>
      </div>
    );
  }

  // Pending gate: If booking is still PENDING, explain approval requirement
  if (booking.status === 'PENDING') {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
          <Clock className="w-7 h-7" />
        </div>
        <h2 className="font-serif text-2xl font-medium text-slate-900">
          Approval Pending
        </h2>
        <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
          Reservation <strong>{booking.bookingReference}</strong> is currently awaiting hotel front-desk confirmation. Your official voucher will be released here as soon as hotel management approves the stay.
        </p>
        <Link
          to="/guest/bookings"
          className="inline-block px-5 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-semibold hover:bg-emerald-900 transition-colors"
        >
          Back to My Reservations
        </Link>
      </div>
    );
  }

  const prop = booking.propertyId || {};
  const room = booking.roomTypeId || {};

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="flex items-center justify-between print:hidden">
        <Link
          to="/guest/bookings"
          className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-emerald-800 font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Reservations</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save Voucher</span>
        </button>
      </div>

      {/* Official Voucher Card Container */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-lg space-y-8 print:shadow-none print:border-none print:p-0">
        {/* Voucher Header with Crest */}
        <div className="flex items-start justify-between pb-6 border-b-2 border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-900 to-emerald-700 text-white flex items-center justify-center shadow-md">
              <Building2 className="w-7 h-7 text-emerald-100" />
            </div>
            <div>
              <span className="font-serif text-xl font-bold tracking-tight text-slate-900">
                Hotel AI
              </span>
              <span className="text-[10px] font-mono tracking-widest text-emerald-800 uppercase block font-semibold">
                CONFIRMED GUEST VOUCHER
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">
              BOOKING REFERENCE
            </span>
            <span className="font-mono font-bold text-lg text-emerald-900">
              {booking.bookingReference}
            </span>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold mt-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>CONFIRMED BY HOTEL</span>
            </div>
          </div>
        </div>

        {/* Property & Stay Key Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-100 text-xs">
          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold mb-1">
              HOTEL DESTINATION
            </span>
            <h3 className="font-serif font-bold text-base text-slate-900">{prop.name}</h3>
            <p className="text-slate-600 mt-1 leading-relaxed">
              {prop.address?.street ? `${prop.address.street}, ` : ''}
              {prop.address?.city}, {prop.address?.country}
            </p>
            {prop.contactPhone && (
              <span className="text-slate-500 block mt-1">
                Front Desk Tel: {prop.contactPhone}
              </span>
            )}
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold mb-1">
              RESERVED GUEST
            </span>
            <h4 className="font-semibold text-slate-900 text-sm">{booking.guest?.fullName}</h4>
            <span className="text-slate-500 block">{booking.guest?.email}</span>
            <span className="text-slate-500 block">{booking.guest?.phone}</span>
            {booking.guest?.nationality && (
              <span className="text-slate-500 block">Nationality: {booking.guest.nationality}</span>
            )}
          </div>
        </div>

        {/* Schedule & Timing Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-emerald-50/40 rounded-2xl border border-emerald-100/80 text-xs">
          <div>
            <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">
              CHECK-IN
            </span>
            <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
              {new Date(booking.checkIn).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <span className="text-[10px] text-slate-500">From {prop.checkInTime || '2:00 PM'}</span>
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">
              CHECK-OUT
            </span>
            <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
              {new Date(booking.checkOut).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <span className="text-[10px] text-slate-500">By {prop.checkOutTime || '12:00 PM'}</span>
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">
              LENGTH OF STAY
            </span>
            <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
              {booking.nights} Night(s)
            </span>
            <span className="text-[10px] text-slate-500">{booking.rooms || 1} Room{(booking.rooms || 1) > 1 ? 's' : ''}</span>
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">
              PARTY SIZE
            </span>
            <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
              {booking.adults} Adults
            </span>
            <span className="text-[10px] text-slate-500">
              {booking.children > 0 ? `${booking.children} Children` : 'No Children'}
            </span>
          </div>
        </div>

        {/* Accommodation Specs */}
        <div className="space-y-3 pb-6 border-b border-slate-100 text-xs">
          <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
            ROOM ALLOCATION
          </span>
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div>
              <span className="font-semibold text-sm text-slate-900 block">{room.name}</span>
              <span className="text-slate-500 text-[11px]">{room.category} · {room.bedConfig}</span>
            </div>
            <span className="font-mono text-emerald-800 font-semibold">
              {booking.pricing?.currency || 'PKR'} {booking.pricing?.ratePerNight?.toLocaleString()} / night
            </span>
          </div>
        </div>

        {/* Financial Itemization */}
        <div className="space-y-2 pb-6 border-b border-slate-100 text-xs">
          <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-2">
            PAYMENT SUMMARY
          </span>
          <div className="flex justify-between text-slate-600">
            <span>Base Room Rate ({booking.nights} nights)</span>
            <span className="font-mono">{booking.pricing?.currency || 'PKR'} {booking.pricing?.roomTotal?.toLocaleString()}</span>
          </div>
          {booking.pricing?.discount > 0 && (
            <div className="flex justify-between text-emerald-800 font-medium">
              <span>Promotional Discount</span>
              <span className="font-mono">-{booking.pricing?.currency || 'PKR'} {booking.pricing?.discount?.toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-600">
            <span>Taxes & GST ({Math.round((booking.pricing?.taxRate ?? 0.16) * 100)}%)</span>
            <span className="font-mono">{booking.pricing?.currency || 'PKR'} {booking.pricing?.taxes?.toLocaleString()}</span>
          </div>
          <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-slate-900">
            <span>Total Payable Amount</span>
            <span className="font-mono text-emerald-900">
              {booking.pricing?.currency || 'PKR'} {booking.pricing?.totalAmount?.toLocaleString()}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 pt-1">
            Payment Method: <strong>{booking.paymentMethod?.replace('_', ' ')}</strong> · Payment Status: <strong>{booking.paymentStatus}</strong>
          </div>
        </div>

        {/* Special Instructions & QR */}
        <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pt-2 text-[11px] text-slate-500">
          <div className="space-y-1.5 flex-1">
            <h5 className="font-semibold text-slate-800">Check-In Instructions:</h5>
            <p className="leading-relaxed">
              Please present this voucher along with an original government-issued photo ID (CNIC or Passport) at the hotel front desk upon arrival.
            </p>
            {booking.specialRequests && (
              <p className="text-emerald-900 italic mt-1">
                Special Requests noted: "{booking.specialRequests}"
              </p>
            )}
          </div>

          <div className="w-24 h-24 p-2 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col items-center justify-center shrink-0 text-slate-700">
            <QrCode className="w-14 h-14" />
            <span className="text-[9px] font-mono mt-1">VOUCHER ID</span>
          </div>
        </div>
      </div>
    </div>
  );
};
