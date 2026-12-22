import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  MicOff,
  PhoneOff,
  SlidersHorizontal,
  ShieldCheck,
  Building2,
  Hand,
  Square,
  RefreshCw,
  CheckCircle2,
  X,
  CalendarDays,
  Users,
  User as UserIcon,
  Mail,
  Phone,
  Tag,
  MessageSquare,
  Copy,
  Check,
  ArrowUpRight,
  AlertCircle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  VoiceStatus,
  VoiceTurnMode,
  BookingDetailsDraft,
  BookingConfirmationData,
} from '../../hooks/useVoiceConcierge';

const TOOL_FRIENDLY_LABELS: Record<string, string> = {
  discover_marketplace_properties: 'Searching marketplace stays...',
  ask_property_policies_rag: 'Checking verified hotel policies...',
  check_room_availability: 'Checking live room availability...',
  calculate_stay_quote: 'Calculating exact stay pricing...',
  prepare_booking_details: 'Preparing your booking details...',
  execute_reservation: 'Submitting reservation...',
  lookup_reservation: 'Looking up reservation...',
  cancel_reservation: 'Updating reservation...',
};

export interface BookingPopupsProps {
  bookingDraft: BookingDetailsDraft | null;
  submittingBooking: boolean;
  bookingSubmitError: string | null;
  onSubmitBookingDetails: (payload: {
    fullName: string;
    email: string;
    phone: string;
    promoCode: string;
    specialRequests: string;
  }) => void;
  onCancelBookingDetails: () => void;
  bookingConfirmation: BookingConfirmationData | null;
  onCloseConfirmation: () => void;
  onNavigateReservations: () => void;
  dismissLabel?: string;
}

/**
 * Reusable Two-Step Interactive Booking Popups:
 * Popup 1 — Editable Guest Booking Details (Name, Email, Phone, Promo, Special Requests)
 * Popup 2 — Verified Booking Confirmation (Reference Code, Stay Summary, Pending Approval)
 */
export const BookingPopups: React.FC<BookingPopupsProps> = ({
  bookingDraft,
  submittingBooking,
  bookingSubmitError,
  onSubmitBookingDetails,
  onCancelBookingDetails,
  bookingConfirmation,
  onCloseConfirmation,
  onNavigateReservations,
  dismissLabel = 'Done',
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    if (bookingDraft) {
      setFullName(bookingDraft.guest?.fullName || '');
      setEmail(bookingDraft.guest?.email || '');
      setPhone(bookingDraft.guest?.phone || '');
      setPromoCode(bookingDraft.promoCode || '');
      setSpecialRequests(bookingDraft.specialRequests || '');
      setLocalValidationError(null);
    }
  }, [bookingDraft]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setLocalValidationError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalValidationError('Please enter a valid email address.');
      return;
    }
    if (cleanPhone.replace(/[^0-9+]/g, '').length < 7) {
      setLocalValidationError('Please enter a valid phone number (include country code if applicable).');
      return;
    }

    setLocalValidationError(null);
    onSubmitBookingDetails({
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      promoCode: promoCode.trim(),
      specialRequests: specialRequests.trim(),
    });
  };

  const handleCopyRef = (refCode: string) => {
    navigator.clipboard?.writeText(refCode).catch(() => {});
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  if (!bookingDraft && !bookingConfirmation) return null;

  return (
    <>
      {/* POPUP 1: EDITABLE BOOKING DETAILS MODAL */}
      {bookingDraft && !bookingConfirmation && (
        <div className="absolute inset-0 z-30 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3.5 animate-in fade-in duration-150">
          <div className="w-full max-h-full overflow-y-auto bg-white text-slate-800 rounded-2xl shadow-2xl border border-emerald-200 flex flex-col">
            <div className="px-4 py-3 bg-gradient-to-r from-emerald-950 to-emerald-800 text-white flex items-center justify-between rounded-t-2xl shrink-0">
              <div>
                <h4 className="font-serif font-semibold text-sm leading-tight">
                  Confirm Your Booking Details
                </h4>
                <p className="text-[10.5px] text-emerald-200/90 mt-0.5">
                  Review or edit your contact info before submitting
                </p>
              </div>
              <button
                type="button"
                onClick={onCancelBookingDetails}
                disabled={submittingBooking}
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mx-4 mt-3.5 p-3 rounded-xl bg-emerald-50/90 border border-emerald-200/80 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-serif font-bold text-slate-900 truncate">
                    {bookingDraft.propertyName}
                  </div>
                  <div className="text-[11px] font-medium text-emerald-800 truncate">
                    {bookingDraft.roomTypeName} · {bookingDraft.rooms} room{bookingDraft.rooms > 1 ? 's' : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-emerald-900 font-mono">
                    {bookingDraft.pricing.currency} {bookingDraft.pricing.totalAmount.toLocaleString()}
                  </div>
                  <div className="text-[9.5px] text-slate-500">incl. taxes</div>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-slate-600 pt-1 border-t border-emerald-200/60">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3 h-3 text-emerald-700" />
                  {bookingDraft.checkIn} → {bookingDraft.checkOut} ({bookingDraft.nights}n)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3 h-3 text-emerald-700" />
                  {bookingDraft.adults} Adult{bookingDraft.adults > 1 ? 's' : ''}
                  {bookingDraft.children > 0 ? `, ${bookingDraft.children} Child` : ''}
                </span>
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="p-4 space-y-2.5">
              {(localValidationError || bookingSubmitError) && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{localValidationError || bookingSubmitError}</span>
                </div>
              )}

              <div>
                <label className="text-[10.5px] font-semibold text-slate-700 block mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Bilal Tariq"
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10.5px] font-semibold text-slate-700 block mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10.5px] font-semibold text-slate-700 block mb-1">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-semibold text-slate-600 block mb-1">
                    Promo Code
                  </label>
                  <div className="relative">
                    <Tag className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder="Optional"
                      className="w-full pl-7 pr-2.5 py-1.5 text-[11px] rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-700 bg-white uppercase"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10.5px] font-semibold text-slate-600 block mb-1">
                    Special Request
                  </label>
                  <div className="relative">
                    <MessageSquare className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Late check-in..."
                      className="w-full pl-7 pr-2.5 py-1.5 text-[11px] rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-700 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={onCancelBookingDetails}
                  disabled={submittingBooking}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="flex-[1.5] py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {submittingBooking ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm &amp; Book</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP 2: BOOKING CONFIRMATION MODAL */}
      {bookingConfirmation && (
        <div className="absolute inset-0 z-30 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3.5 animate-in fade-in duration-150">
          <div className="w-full max-h-full overflow-y-auto bg-white text-slate-800 rounded-2xl shadow-2xl border border-emerald-200 overflow-hidden">
            <div className="px-5 pt-5 pb-4 bg-gradient-to-b from-emerald-50 to-white text-center border-b border-emerald-100">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto mb-2.5">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                Pending Hotel Approval
              </span>
              <h4 className="font-serif font-bold text-base text-slate-900 mt-1.5">
                Reservation Submitted!
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Sent to the front desk &amp; linked to your account
              </p>

              <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-950 text-emerald-100 font-mono text-xs font-bold tracking-wider">
                <span>{bookingConfirmation.bookingReference}</span>
                <button
                  type="button"
                  onClick={() => handleCopyRef(bookingConfirmation.bookingReference)}
                  className="p-1 rounded hover:bg-white/15 text-emerald-300 cursor-pointer"
                  title="Copy Booking Reference"
                >
                  {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="p-4 space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Property</span>
                  <span className="font-semibold text-slate-900 text-right">{bookingConfirmation.propertyName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Room</span>
                  <span className="font-medium text-slate-800 text-right">{bookingConfirmation.roomTypeName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Dates</span>
                  <span className="font-mono text-[11px] text-slate-800">
                    {bookingConfirmation.checkIn} → {bookingConfirmation.checkOut} ({bookingConfirmation.nights}n)
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200">
                  <span className="text-slate-500">Guest</span>
                  <span className="font-medium text-slate-900 text-right">{bookingConfirmation.guestName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Email</span>
                  <span className="font-mono text-[10.5px] text-slate-700 truncate">{bookingConfirmation.guestEmail}</span>
                </div>
                {bookingConfirmation.guestPhone && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Phone</span>
                    <span className="font-mono text-[10.5px] text-slate-700">{bookingConfirmation.guestPhone}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200">
                  <span className="font-semibold text-slate-700">Total (Pay on Arrival)</span>
                  <span className="font-mono font-bold text-emerald-900">
                    {bookingConfirmation.currency} {bookingConfirmation.totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onCloseConfirmation}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {dismissLabel}
                </button>
                <Link
                  to="/guest/bookings"
                  onClick={onNavigateReservations}
                  className="flex-[1.4] py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>My Reservations</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface VoiceCallOverlayProps extends Omit<BookingPopupsProps, 'dismissLabel'> {
  voiceStatus: VoiceStatus;
  isMuted: boolean;
  turnMode: VoiceTurnMode;
  noiseGuard: boolean;
  isPushToTalkActive: boolean;
  activeToolName: string | null;
  voiceError: string | null;
  audioLevel: number;
  isAudioPlaybackBlocked?: boolean;
  onUnlockAudio?: () => void;
  propertyName?: string;
  onToggleMute: () => void;
  onSetTurnMode: (mode: VoiceTurnMode) => void;
  onSetNoiseGuard: (enabled: boolean) => void;
  onStartPushToTalk: () => void;
  onStopPushToTalk: () => void;
  onInterrupt: () => void;
  onEndCall: () => void;
  onRetryCall: () => void;
}

export const VoiceCallOverlay: React.FC<VoiceCallOverlayProps> = ({
  voiceStatus,
  isMuted,
  turnMode,
  noiseGuard,
  isPushToTalkActive,
  activeToolName,
  voiceError,
  audioLevel,
  isAudioPlaybackBlocked,
  onUnlockAudio,
  propertyName,
  onToggleMute,
  onSetTurnMode,
  onSetNoiseGuard,
  onStartPushToTalk,
  onStopPushToTalk,
  onInterrupt,
  onEndCall,
  onRetryCall,
  bookingDraft,
  submittingBooking,
  bookingSubmitError,
  onSubmitBookingDetails,
  onCancelBookingDetails,
  bookingConfirmation,
  onCloseConfirmation,
  onNavigateReservations,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  useEffect(() => {
    if (voiceStatus === 'ERROR' || voiceStatus === 'IDLE') return;
    const interval = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [voiceStatus]);

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const orbScale =
    voiceStatus === 'SPEAKING'
      ? 1 + Math.max(0.06, audioLevel * 0.28)
      : voiceStatus === 'LISTENING' && !isMuted
      ? 1 + audioLevel * 0.22
      : voiceStatus === 'THINKING' || voiceStatus === 'TOOL_RUNNING'
      ? 1.05
      : 1;

  const orbGradient =
    voiceStatus === 'ERROR'
      ? 'from-rose-500 via-rose-600 to-red-900 shadow-rose-500/40'
      : voiceStatus === 'SPEAKING'
      ? 'from-emerald-300 via-teal-400 to-emerald-700 shadow-emerald-400/50'
      : voiceStatus === 'THINKING' || voiceStatus === 'TOOL_RUNNING'
      ? 'from-amber-300 via-emerald-400 to-teal-700 shadow-amber-400/40'
      : isMuted
      ? 'from-slate-500 via-slate-600 to-slate-800 shadow-slate-500/20'
      : 'from-emerald-400 via-emerald-600 to-teal-900 shadow-emerald-500/40';

  const statusHeadline =
    voiceStatus === 'CONNECTING'
      ? 'Connecting to Marin...'
      : voiceStatus === 'ERROR'
      ? 'Connection Interrupted'
      : voiceStatus === 'TOOL_RUNNING'
      ? (activeToolName && TOOL_FRIENDLY_LABELS[activeToolName]) || 'Checking hotel system...'
      : voiceStatus === 'THINKING'
      ? 'Marin is thinking...'
      : voiceStatus === 'SPEAKING'
      ? 'Marin is speaking'
      : isMuted
      ? 'Microphone muted'
      : turnMode === 'PUSH_TO_TALK'
      ? isPushToTalkActive
        ? 'Listening...'
        : 'Hold mic button to speak'
      : 'Listening';

  const statusSubline =
    voiceStatus === 'ERROR'
      ? voiceError || 'Tap retry to reconnect voice call.'
      : voiceStatus === 'SPEAKING' && turnMode === 'HANDS_FREE' && !noiseGuard
      ? 'Speak anytime to interrupt'
      : voiceStatus === 'LISTENING' && !isMuted
      ? 'Ask about stays, rates, policies, or booking'
      : 'Transcript automatically saved to your session';

  return (
    <div className="relative flex-1 flex flex-col bg-gradient-to-b from-[#041812] via-[#06241B] to-[#03110D] text-white overflow-hidden select-none">
      {/* Subtle Ambient Background Glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40 transition-opacity duration-500"
        style={{
          background:
            voiceStatus === 'SPEAKING'
              ? 'radial-gradient(circle at 50% 42%, rgba(16,185,129,0.34) 0%, rgba(4,24,18,0) 64%)'
              : voiceStatus === 'THINKING' || voiceStatus === 'TOOL_RUNNING'
              ? 'radial-gradient(circle at 50% 42%, rgba(245,158,11,0.25) 0%, rgba(4,24,18,0) 64%)'
              : 'radial-gradient(circle at 50% 42%, rgba(20,184,166,0.22) 0%, rgba(4,24,18,0) 64%)',
        }}
      />

      {/* Top Minimal Call Bar */}
      <div className="relative z-10 px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/8 border border-white/12 text-[10.5px] font-medium text-emerald-100 truncate max-w-[230px]">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                voiceStatus === 'ERROR'
                  ? 'bg-rose-400'
                  : voiceStatus === 'CONNECTING'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-emerald-400 animate-pulse'
              }`}
            />
            <Building2 className="w-3 h-3 text-emerald-300 shrink-0" />
            <span className="truncate">{propertyName || 'All Marketplace Stays'}</span>
          </span>
          {voiceStatus !== 'ERROR' && (
            <span className="text-[10px] font-mono text-emerald-300/70 shrink-0">
              {formatDuration(callSeconds)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowSettings((prev) => !prev)}
          className={`p-2 rounded-full border transition-colors cursor-pointer ${
            showSettings
              ? 'bg-emerald-600/40 border-emerald-400/50 text-white'
              : 'bg-white/8 border-white/12 text-emerald-200 hover:bg-white/15'
          }`}
          title="Audio & Noise Shield Settings"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Collapsible Audio Settings Popover */}
      {showSettings && (
        <div className="relative z-20 mx-4 mb-2 p-3 rounded-2xl bg-[#07291F]/95 border border-emerald-500/30 shadow-xl space-y-2.5 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-100">Voice Audio Settings</span>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="text-emerald-300/70 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-emerald-200/80">Speaking Mode</span>
            <div className="flex items-center bg-black/35 p-0.5 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => onSetTurnMode('HANDS_FREE')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                  turnMode === 'HANDS_FREE'
                    ? 'bg-emerald-600 text-white'
                    : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                Hands-Free
              </button>
              <button
                type="button"
                onClick={() => onSetTurnMode('PUSH_TO_TALK')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                  turnMode === 'PUSH_TO_TALK'
                    ? 'bg-emerald-600 text-white'
                    : 'text-emerald-200/70 hover:text-white'
                }`}
              >
                Hold to Talk
              </button>
            </div>
          </div>

          {turnMode === 'HANDS_FREE' && (
            <div className="flex items-start justify-between gap-3 pt-1.5 border-t border-white/10">
              <div>
                <div className="text-[10.5px] font-medium text-emerald-100 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Noise Shield</span>
                </div>
                <p className="text-[9.5px] text-emerald-200/65 leading-snug mt-0.5">
                  Auto-mutes mic while Marin speaks so loud speakers or room noise won&apos;t interrupt. Turn OFF for instant barge-in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetNoiseGuard(!noiseGuard)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border shrink-0 cursor-pointer ${
                  noiseGuard
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                {noiseGuard ? 'ON' : 'OFF'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Center Living Voice Orb */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="relative flex items-center justify-center w-48 h-48">
          <div
            className={`absolute rounded-full transition-transform duration-100 ease-out ${
              voiceStatus === 'SPEAKING'
                ? 'bg-emerald-400/15'
                : voiceStatus === 'THINKING' || voiceStatus === 'TOOL_RUNNING'
                ? 'bg-amber-400/12'
                : 'bg-teal-400/12'
            }`}
            style={{
              width: '172px',
              height: '172px',
              transform: `scale(${orbScale * 1.12})`,
            }}
          />

          <div
            className={`absolute rounded-full border transition-transform duration-150 ease-out ${
              voiceStatus === 'SPEAKING'
                ? 'border-emerald-300/35'
                : voiceStatus === 'THINKING' || voiceStatus === 'TOOL_RUNNING'
                ? 'border-amber-300/35 animate-spin'
                : 'border-emerald-400/20'
            }`}
            style={{
              width: '150px',
              height: '150px',
              transform: `scale(${orbScale * 1.04})`,
              animationDuration: '6s',
            }}
          />

          <div
            className={`relative w-32 h-32 rounded-full bg-gradient-to-br ${orbGradient} shadow-2xl transition-transform duration-100 ease-out flex items-center justify-center overflow-hidden`}
            style={{ transform: `scale(${orbScale})` }}
          >
            <div className="absolute -top-5 -left-5 w-24 h-24 rounded-full bg-white/25 blur-xl" />
            <div className="absolute -bottom-6 -right-4 w-24 h-24 rounded-full bg-emerald-950/45 blur-lg" />

            <div className="relative z-10 text-white/90">
              {voiceStatus === 'THINKING' || voiceStatus === 'TOOL_RUNNING' || voiceStatus === 'CONNECTING' ? (
                <RefreshCw className="w-8 h-8 animate-spin opacity-90" />
              ) : voiceStatus === 'ERROR' ? (
                <AlertCircle className="w-9 h-9 text-rose-100" />
              ) : isMuted ? (
                <MicOff className="w-8 h-8 opacity-85" />
              ) : (
                <Sparkles className="w-8 h-8 opacity-90" />
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-1 max-w-xs">
          <div className="text-base font-serif font-medium tracking-tight text-white">
            {statusHeadline}
          </div>
          <p className="text-[11px] text-emerald-200/70 leading-relaxed">
            {statusSubline}
          </p>
        </div>

        {isAudioPlaybackBlocked && onUnlockAudio && (
          <button
            type="button"
            onClick={onUnlockAudio}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg animate-pulse cursor-pointer transition-colors"
          >
            <Volume2 className="w-4 h-4" />
            <span>Tap to Enable Marin&apos;s Voice</span>
          </button>
        )}

        {voiceStatus === 'ERROR' && (
          <button
            type="button"
            onClick={onRetryCall}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reconnect Call</span>
          </button>
        )}
      </div>

      {/* Bottom Clean Call Controls */}
      <div className="relative z-10 px-6 pb-6 pt-2 flex flex-col items-center gap-3">
        {(voiceStatus === 'SPEAKING' || voiceStatus === 'THINKING') && (
          <button
            type="button"
            onClick={onInterrupt}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-medium text-emerald-100 transition-colors cursor-pointer"
          >
            <Square className="w-2.5 h-2.5 fill-current" />
            <span>Interrupt Marin</span>
          </button>
        )}

        <div className="flex items-center justify-center gap-5">
          {turnMode === 'PUSH_TO_TALK' ? (
            <button
              type="button"
              onPointerDown={(e) => {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                onStartPushToTalk();
              }}
              onPointerUp={(e) => {
                try {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                } catch {
                  // ignore
                }
                onStopPushToTalk();
              }}
              onPointerCancel={onStopPushToTalk}
              onLostPointerCapture={onStopPushToTalk}
              className={`h-14 px-6 rounded-full font-semibold text-xs flex items-center gap-2 border transition-all touch-none cursor-pointer ${
                isPushToTalkActive
                  ? 'bg-emerald-500 border-emerald-300 text-white scale-105 shadow-lg shadow-emerald-500/40'
                  : 'bg-white/12 border-white/20 text-white hover:bg-white/20'
              }`}
            >
              <Hand className="w-4 h-4" />
              <span>{isPushToTalkActive ? 'Release to Send' : 'Hold to Speak'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleMute}
              disabled={voiceStatus === 'CONNECTING' || voiceStatus === 'ERROR'}
              className={`w-13 h-13 rounded-full flex items-center justify-center border transition-all cursor-pointer disabled:opacity-40 ${
                isMuted
                  ? 'bg-amber-500/25 border-amber-400/60 text-amber-200 hover:bg-amber-500/35'
                  : 'bg-white/12 border-white/18 text-white hover:bg-white/20'
              }`}
              title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          )}

          <button
            type="button"
            onClick={onEndCall}
            className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 active:scale-95 text-white flex items-center justify-center shadow-xl shadow-rose-900/50 transition-all cursor-pointer"
            title="End Voice Call & Return to Session"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Popup 1 (Editable Details) & Popup 2 (Confirmation) */}
      <BookingPopups
        bookingDraft={bookingDraft}
        submittingBooking={submittingBooking}
        bookingSubmitError={bookingSubmitError}
        onSubmitBookingDetails={onSubmitBookingDetails}
        onCancelBookingDetails={onCancelBookingDetails}
        bookingConfirmation={bookingConfirmation}
        onCloseConfirmation={onCloseConfirmation}
        onNavigateReservations={onNavigateReservations}
        dismissLabel="Back to Call"
      />
    </div>
  );
};
