import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { AuthModal } from '../../components/marketplace/AuthModal';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Building2,
  CreditCard,
  AlertCircle,
  FileText,
  Sparkles,
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const propertyId = searchParams.get('propertyId');
  const roomTypeId = searchParams.get('roomTypeId');
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const adults = Number(searchParams.get('adults')) || 2;
  const children = Number(searchParams.get('children')) || 0;
  const promoCode = searchParams.get('promoCode') || undefined;

  const [property, setProperty] = useState<any>(null);
  const [roomType, setRoomType] = useState<any>(null);
  const [rateQuote, setRateQuote] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [fullName, setFullName] = useState<string>(user?.fullName || '');
  const [email, setEmail] = useState<string>(user?.email || '');
  const [phone, setPhone] = useState<string>('');
  const [nationality, setNationality] = useState<string>('Pakistani');
  const [identityDocument, setIdentityDocument] = useState<string>('');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'CARD_ON_ARRIVAL' | 'CASH'>('CARD_ON_ARRIVAL');

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isRoomAvailable, setIsRoomAvailable] = useState<boolean>(true);
  const [bookingResult, setBookingResult] = useState<any>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (user) {
      if (!fullName) setFullName(user.fullName || '');
      if (!email) setEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    const fetchQuote = async () => {
      if (!propertyId || !roomTypeId || !checkIn || !checkOut) {
        setError('Missing booking parameters');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const res = await api.post('/marketplace/check-rates', {
          propertyId,
          roomTypeId,
          checkIn,
          checkOut,
          rooms: 1,
          adults,
          children,
          promoCode,
        });

        const data = res.data.data;
        setProperty(data.property);
        setRoomType(data.roomType);
        setRateQuote(data.pricing);
        const available = data.isAvailable !== false;
        setIsRoomAvailable(available);
        if (!available) {
          setError(`Notice: This room is currently sold out for your selected dates (${checkIn} to ${checkOut}). Please select different dates.`);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to calculate rates for this stay');
      } finally {
        setIsLoading(false);
      }
    };

    fetchQuote();
  }, [propertyId, roomTypeId, checkIn, checkOut, adults, children, promoCode]);

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    if (!isRoomAvailable) {
      setError(`Notice: This room is currently sold out for ${checkIn} to ${checkOut}. Please return to the hotel page to pick available dates.`);
      return;
    }

    if (!phone.trim() || !nationality.trim()) {
      setError('Please provide your phone number and nationality for hotel check-in compliance.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await api.post('/marketplace/bookings', {
        propertyId,
        roomTypeId,
        checkIn,
        checkOut,
        rooms: 1,
        adults,
        children,
        guest: {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          nationality: nationality.trim(),
          identityDocument: identityDocument.trim() || undefined,
        },
        specialRequests: specialRequests.trim() || undefined,
        paymentMethod,
        promoCode,
      });

      setBookingResult(res.data.data.booking);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit reservation. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto py-24 text-center text-xs text-slate-400">
        <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-800 rounded-full animate-spin mx-auto mb-3" />
        Calculating rates and checking room availability...
      </div>
    );
  }

  // Currency
  const currency = rateQuote?.currency || property?.currency || 'PKR';

  // If booking is submitted successfully, show Confirmation & Pending Status
  if (bookingResult) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-8 animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl border border-emerald-100 p-8 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-800 border-2 border-emerald-200 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-8 h-8 text-emerald-700" />
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-mono font-semibold uppercase mb-2">
              <Clock className="w-3.5 h-3.5" />
              <span>Status: Awaiting Hotel Confirmation</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-slate-900">
              Reservation Request Received!
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Booking Reference: <span className="font-mono font-bold text-slate-800">{bookingResult.bookingReference}</span>
            </p>
          </div>

          <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100/90 text-left text-xs text-emerald-950 space-y-2 max-w-lg mx-auto">
            <h4 className="font-semibold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-800" />
              <span>What happens next?</span>
            </h4>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              1. The hotel front desk management at <strong>{property?.name}</strong> has received your reservation and is confirming room availability.
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              2. Once approved, your status updates to <strong>CONFIRMED</strong> and your official confirmed voucher will be unlocked.
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              3. After your stay is completed, you'll be able to leave a verified 6-category review.
            </p>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/guest/bookings"
              className="w-full sm:w-auto px-6 py-3 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-md transition-colors text-center"
            >
              View My Reservations
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto px-6 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors text-center"
            >
              Return to Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
            SECURE DIRECT RESERVATION
          </span>
          <h1 className="text-2xl font-serif text-slate-900 font-medium mt-0.5">
            Confirm & Request Stay
          </h1>
        </div>
      </div>

      {!isRoomAvailable && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold text-rose-900 text-sm">Room Unavailable for Selected Dates</p>
              <p className="text-[11px] text-rose-700 mt-0.5">
                This room is already reserved from <span className="font-semibold">{checkIn}</span> to <span className="font-semibold">{checkOut}</span>. Please choose open dates from the availability calendar.
              </p>
            </div>
          </div>
          {property?.slug && (
            <Link
              to={`/properties/${property.slug}`}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold text-xs shrink-0 text-center transition-colors shadow-xs"
            >
              Select Open Dates
            </Link>
          )}
        </div>
      )}

      {error && isRoomAvailable && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Form & Stay Info (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Google Auth Status Notice */}
          {!user ? (
            <div className="p-6 bg-emerald-50/70 border border-emerald-200 rounded-3xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-900 font-semibold text-xs">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>Sign in required before final confirmation</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Connect your Google account so your reservation is linked to your verified guest profile.
              </p>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                Continue with Google
              </button>
            </div>
          ) : (
            <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-serif font-bold text-sm flex items-center justify-center">
                  {user.fullName ? user.fullName[0].toUpperCase() : 'G'}
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">{user.fullName}</span>
                  <span className="text-[11px] text-slate-500 block">{user.email}</span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                Verified Account
              </span>
            </div>
          )}

          {/* Guest Stay Information Form */}
          <form onSubmit={handleSubmitBooking} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
            <div>
              <h3 className="font-serif text-lg font-medium text-slate-900">
                1. Guest Identification Details
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Required for hotel check-in registration and regulatory guest manifest.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="As shown on CNIC / Passport"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Contact Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Nationality *
                </label>
                <input
                  type="text"
                  required
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="e.g. Pakistani"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  CNIC or Passport Number
                </label>
                <input
                  type="text"
                  value={identityDocument}
                  onChange={(e) => setIdentityDocument(e.target.value)}
                  placeholder="e.g. 35201-1234567-1"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                />
              </div>
            </div>

            {/* Special Requests */}
            <div className="pt-2">
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Special Requests & Arrival Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="e.g. Estimated arrival around 4 PM, quiet room requested..."
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
              />
            </div>

            {/* Payment Method Preference */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="font-serif text-lg font-medium text-slate-900">
                2. Payment Method
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'CARD_ON_ARRIVAL'
                      ? 'border-emerald-800 bg-emerald-50/40 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'CARD_ON_ARRIVAL'}
                      onChange={() => setPaymentMethod('CARD_ON_ARRIVAL')}
                      className="accent-emerald-800"
                    />
                    <div>
                      <span className="text-xs font-semibold text-slate-900 block">
                        Credit / Debit Card on Arrival
                      </span>
                      <span className="text-[10px] text-slate-500">Pay at the hotel front desk</span>
                    </div>
                  </div>
                  <CreditCard className="w-4 h-4 text-emerald-800" />
                </label>

                <label
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'CASH'
                      ? 'border-emerald-800 bg-emerald-50/40 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'CASH'}
                      onChange={() => setPaymentMethod('CASH')}
                      className="accent-emerald-800"
                    />
                    <div>
                      <span className="text-xs font-semibold text-slate-900 block">
                        Cash on Arrival
                      </span>
                      <span className="text-[10px] text-slate-500">Settle in {currency} upon arrival</span>
                    </div>
                  </div>
                  <FileText className="w-4 h-4 text-slate-500" />
                </label>
              </div>
            </div>

            {/* Submit Reservation Request CTA */}
            <div className="pt-4 border-t border-slate-100">
              <button
                type="submit"
                disabled={isSubmitting || !isRoomAvailable}
                className="w-full py-4 bg-emerald-800 hover:bg-emerald-900 text-white rounded-2xl text-sm font-semibold tracking-wide shadow-md shadow-emerald-900/25 transition-all cursor-pointer disabled:opacity-50 active:scale-98"
              >
                {isSubmitting
                  ? 'Transmitting Request...'
                  : !isRoomAvailable
                  ? 'Room Sold Out for Selected Dates'
                  : 'Submit Reservation (Awaiting Confirmation)'}
              </button>
              <p className="text-center text-[10px] text-slate-400 mt-2">
                By submitting, you request a booking that will be confirmed by the hotel administration.
              </p>
            </div>
          </form>
        </div>

        {/* Right Column: Order Summary Card (1 Col) */}
        <div>
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5 sticky top-24">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                RESERVATION SUMMARY
              </span>
              <h3 className="font-serif text-lg font-medium text-slate-900 mt-0.5">
                {property?.name || 'Hotel'}
              </h3>
              <p className="text-xs text-slate-500">
                {property?.address?.city}, {property?.address?.country}
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Room:</span>
                <span className="font-semibold text-slate-900">{roomType?.name || 'Selected Room'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dates:</span>
                <span className="font-medium font-mono text-[11px]">{checkIn} → {checkOut}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration:</span>
                <span>{rateQuote?.nights || 1} Night(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Guests:</span>
                <span>{adults} Adults{children > 0 ? `, ${children} Children` : ''}</span>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Room Stay ({rateQuote?.nights || 1} nights)</span>
                <span className="font-mono">{currency} {rateQuote?.roomTotal?.toLocaleString()}</span>
              </div>

              {rateQuote?.discount > 0 && (
                <div className="flex justify-between text-emerald-800 font-medium">
                  <span>Promo Discount ({rateQuote?.promoCode})</span>
                  <span className="font-mono">-{currency} {rateQuote?.discount?.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Taxes & GST ({Math.round((rateQuote?.taxRate ?? 0.16) * 100)}%)</span>
                <span className="font-mono">{currency} {rateQuote?.taxes?.toLocaleString()}</span>
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-200 text-slate-900 font-bold text-base">
                <span>Total Due</span>
                <span className="font-mono">{currency} {rateQuote?.totalAmount?.toLocaleString()}</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl text-[10px] text-emerald-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {property?.policies?.cancellationPolicy ||
                  `Free cancellation up to ${property?.policies?.cancellationDeadlineHours ?? 48} hours before check-in.`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Google Auth Gate Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => setIsAuthModalOpen(false)}
        title="Sign in with Google to reserve"
        subtitle="Sign in to link this reservation to your guest account and unlock your voucher once confirmed."
      />
    </div>
  );
};
