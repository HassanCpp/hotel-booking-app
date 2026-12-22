import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Minimize2,
  Maximize2,
  Building2,
  Clock,
  ArrowUpRight,
  Mic,
  Lock,
  UserCheck,
  History,
  Plus,
  Trash2,
  MessageSquare,
  ChevronLeft,
} from 'lucide-react';
import { KnowledgeApi, type RagCitation, type GuestChatSummary } from '../../api/knowledge';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { AuthModal } from './AuthModal';
import { VoiceCallOverlay, BookingPopups } from './VoiceCallOverlay';
import {
  useVoiceConcierge,
  type VoiceBookingAction,
  type BookingDetailsDraft,
  type BookingConfirmationData,
} from '../../hooks/useVoiceConcierge';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: RagCitation[];
  confidence?: 'HIGH' | 'MEDIUM' | 'FALLBACK';
  toolCallsMade?: string[];
  bookingAction?: {
    type:
      | 'ROOMS_AVAILABLE'
      | 'QUOTE_GENERATED'
      | 'BOOKING_DETAILS_REQUIRED'
      | 'BOOKING_CONFIRMED'
      | 'BOOKING_CANCELLED'
      | 'GENERAL';
    data?: any;
  };
  timestamp: Date;
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content:
    '👋 Welcome to our Hotel Marketplace AI Concierge! I have full verified knowledge across all hotels and properties on our platform. Ask me to discover stays, compare amenities, check room availability, or guide you through direct booking!',
  timestamp: new Date(),
};

const createNewSessionId = () =>
  `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

export const FloatingChatbotWidget: React.FC = () => {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const location = useLocation();

  // Active property context (if viewing a specific property page, otherwise platform-wide)
  const [currentProperty, setCurrentProperty] = useState<{ id: string; name: string } | null>(null);

  // Persistent surveillance session ID across tab/page reloads
  const [sessionId, setSessionId] = useState<string>(() => {
    let sid = sessionStorage.getItem('hotel_marketplace_concierge_session_id');
    if (!sid) {
      sid = createNewSessionId();
      sessionStorage.setItem('hotel_marketplace_concierge_session_id', sid);
    }
    return sid;
  });

  // Guest Past Chats drawer state
  const [showHistory, setShowHistory] = useState(false);
  const [pastChats, setPastChats] = useState<GuestChatSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [hydratingSession, setHydratingSession] = useState(false);
  const hydratedSessionRef = useRef<string | null>(null);

  // Interactive Voice/Chat Booking Popups (Popup 1: Editable Details, Popup 2: Confirmation)
  const [bookingDraft, setBookingDraft] = useState<BookingDetailsDraft | null>(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingSubmitError, setBookingSubmitError] = useState<string | null>(null);
  const [bookingConfirmation, setBookingConfirmation] = useState<BookingConfirmationData | null>(null);

  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleVoiceTranscriptCommit = useCallback(
    (turn: {
      role: 'user' | 'assistant';
      content: string;
      toolCallsMade?: string[];
      bookingAction?: VoiceBookingAction;
    }) => {
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        // Coalesce consecutive user voice fragments from the same turn into one message bubble
        if (
          turn.role === 'user' &&
          last &&
          last.role === 'user' &&
          last.id.startsWith('voice-user-') &&
          Date.now() - new Date(last.timestamp).getTime() <= 20000
        ) {
          const merged = `${last.content} ${turn.content}`.trim();
          return [
            ...prev.slice(0, -1),
            { ...last, content: merged, timestamp: new Date() },
          ];
        }

        return [
          ...prev,
          {
            id: `voice-${turn.role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: turn.role,
            content: turn.content,
            toolCallsMade: turn.toolCallsMade,
            bookingAction: turn.bookingAction,
            timestamp: new Date(),
          },
        ];
      });
    },
    []
  );

  const handleBookingDetailsRequest = useCallback((draft: BookingDetailsDraft) => {
    setBookingSubmitError(null);
    setBookingConfirmation(null);
    setBookingDraft(draft);
  }, []);

  const handleBookingConfirmed = useCallback((confirmation: BookingConfirmationData) => {
    setBookingDraft(null);
    setBookingSubmitError(null);
    setBookingConfirmation(confirmation);
  }, []);

  const {
    voiceStatus,
    isVoiceActive,
    isMuted,
    turnMode,
    noiseGuard,
    isPushToTalkActive,
    activeToolName,
    voiceError,
    audioLevel,
    isAudioPlaybackBlocked,
    startVoiceCall,
    unlockAudioPlayback,
    syncExternalTurn,
    toggleMute,
    setTurnMode,
    setNoiseGuard,
    startPushToTalk,
    stopPushToTalk,
    interruptAssistant,
    endVoiceCall,
  } = useVoiceConcierge({
    sessionId,
    propertyId: currentProperty ? currentProperty.id : undefined,
    propertyName: currentProperty ? currentProperty.name : undefined,
    onTranscriptCommit: handleVoiceTranscriptCommit,
    onBookingDetailsRequest: handleBookingDetailsRequest,
    onBookingConfirmed: handleBookingConfirmed,
  });

  // Track property context if user navigates to a specific property page
  useEffect(() => {
    const marketplaceMatch = location.pathname.match(/\/properties\/([^/]+)/);
    const portalMatch = location.pathname.match(/\/portal\/properties\/([^/]+)/);

    if (marketplaceMatch && marketplaceMatch[1]) {
      const slug = marketplaceMatch[1];
      api
        .get(`/marketplace/properties/${slug}`)
        .then((res) => {
          if (res.data?.data?.property) {
            const p = res.data.data.property;
            setCurrentProperty({ id: p._id, name: p.name });
          }
        })
        .catch(() => {});
    } else if (portalMatch && portalMatch[1]) {
      const propId = portalMatch[1];
      api
        .get(`/portal/properties/${propId}`)
        .then((res) => {
          if (res.data?.data?.property) {
            const p = res.data.data.property;
            setCurrentProperty({ id: p._id, name: p.name });
          }
        })
        .catch(() => {});
    }
  }, [location.pathname]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !isVoiceActive) {
      scrollToBottom();
    }
  }, [messages, loading, isOpen, isVoiceActive]);

  // Terminate live voice call if user logs out & reset hydrated state
  useEffect(() => {
    if (!user) {
      if (isVoiceActive) endVoiceCall();
      hydratedSessionRef.current = null;
      setPastChats([]);
      setShowHistory(false);
    }
  }, [user, isVoiceActive, endVoiceCall]);

  const loadPastChats = useCallback(async () => {
    if (!user) return;
    setLoadingHistory(true);
    try {
      const res = await KnowledgeApi.getGuestChats({ limit: 30 });
      setPastChats(res.chats || []);
    } catch {
      // Ignore quietly if guest has no sessions yet
    } finally {
      setLoadingHistory(false);
    }
  }, [user]);

  const loadSessionIntoWidget = useCallback(
    async (targetSessionId: string) => {
      if (!user) return;
      if (isVoiceActive) {
        endVoiceCall();
      }
      setHydratingSession(true);
      try {
        const detail = await KnowledgeApi.getGuestChatById(targetSessionId);
        const mapped: Message[] = (detail.messages || []).map((m, idx) => ({
          id: `hist-${targetSessionId}-${idx}`,
          role: m.role,
          content: m.content,
          confidence: m.confidence,
          citations: (m.citations || []).map((c) => ({
            documentId: c.documentId || '',
            title: c.title,
            snippet: c.snippet,
            tier: c.tier || 'SMALL',
          })),
          timestamp: new Date(m.timestamp),
        }));
        setSessionId(detail.sessionId);
        sessionStorage.setItem('hotel_marketplace_concierge_session_id', detail.sessionId);
        hydratedSessionRef.current = detail.sessionId;
        setMessages(mapped.length > 0 ? mapped : [{ ...WELCOME_MESSAGE, timestamp: new Date() }]);
        if (detail.property?._id && detail.property?.name) {
          setCurrentProperty({ id: detail.property._id, name: detail.property.name });
        }
        setShowHistory(false);
      } catch {
        // Session does not exist yet in DB (fresh session) — keep welcome message
        hydratedSessionRef.current = targetSessionId;
      } finally {
        setHydratingSession(false);
      }
    },
    [user, isVoiceActive, endVoiceCall]
  );

  // Auto-hydrate current session from MongoDB when user signs in / opens widget after reload
  useEffect(() => {
    if (!user || !isOpen) return;
    if (hydratedSessionRef.current === sessionId) return;
    loadSessionIntoWidget(sessionId);
  }, [user, isOpen, sessionId, loadSessionIntoWidget]);

  // Refresh past chats list when history drawer opens
  useEffect(() => {
    if (user && isOpen && showHistory) {
      loadPastChats();
    }
  }, [user, isOpen, showHistory, loadPastChats]);

  // Allow GuestChatsPage "Continue in Concierge" button to open widget directly on a chosen session
  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ sessionId?: string }>;
      const targetSid = custom.detail?.sessionId;
      setIsOpen(true);
      if (targetSid) {
        loadSessionIntoWidget(targetSid);
      }
    };
    window.addEventListener('open-concierge-session', handler);
    return () => window.removeEventListener('open-concierge-session', handler);
  }, [loadSessionIntoWidget]);

  const handleStartNewChat = () => {
    if (isVoiceActive) {
      endVoiceCall();
    }
    const freshId = createNewSessionId();
    sessionStorage.setItem('hotel_marketplace_concierge_session_id', freshId);
    setSessionId(freshId);
    hydratedSessionRef.current = freshId;
    setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);
    setShowHistory(false);
  };

  const handleDeletePastChat = async (e: React.MouseEvent, targetSid: string) => {
    e.stopPropagation();
    if (!window.confirm('Delete this past chat conversation?')) return;
    try {
      await KnowledgeApi.deleteGuestChat(targetSid);
      setPastChats((prev) => prev.filter((c) => c.sessionId !== targetSid));
      if (targetSid === sessionId) {
        handleStartNewChat();
      }
    } catch {
      // ignore
    }
  };

  const suggestedPrompts = [
    'Which hotels are available on the marketplace?',
    'Tell me about Milli Dorms rooms and amenities',
    'What rooms are available from Dec 5 to Dec 7 for 2 adults?',
    'What is the pet and cancellation policy?',
  ];

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || input).trim();
    if (!textToSend || loading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Unified call to Marketplace LangGraph + RAG engine
      const res = await KnowledgeApi.chatWithMarketplace(
        textToSend,
        history,
        sessionId,
        currentProperty ? currentProperty.id : undefined
      );

      const botMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        toolCallsMade: res.toolCallsMade,
        bookingAction: res.bookingAction,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMsg]);

      if (res.bookingAction?.type === 'BOOKING_DETAILS_REQUIRED' && res.bookingAction.data) {
        setBookingDraft(res.bookingAction.data);
      } else if (res.bookingAction?.type === 'BOOKING_CONFIRMED' && res.bookingAction.data) {
        setBookingConfirmation(res.bookingAction.data);
      }

      // Keep active WebRTC voice session and domain gate in sync with typed chat turns
      if (isVoiceActive) {
        syncExternalTurn('user', textToSend);
        syncExternalTurn('assistant', res.answer);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'I apologize, but our concierge service is momentarily resting. Please try asking again in a few moments!',
          confidence: 'FALLBACK',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitBookingDetails = async (form: {
    fullName: string;
    email: string;
    phone: string;
    promoCode: string;
    specialRequests: string;
  }) => {
    if (!bookingDraft || submittingBooking) return;
    setSubmittingBooking(true);
    setBookingSubmitError(null);

    try {
      const idempotencyKey = `popup-${sessionId}-${Date.now()}`;
      const res = await KnowledgeApi.executeVoiceTool(
        'execute_reservation',
        {
          propertyIdOrName: bookingDraft.propertyId,
          roomTypeId: bookingDraft.roomTypeId,
          checkIn: bookingDraft.checkIn,
          checkOut: bookingDraft.checkOut,
          adults: bookingDraft.adults,
          children: bookingDraft.children,
          rooms: bookingDraft.rooms,
          promoCode: form.promoCode || undefined,
          specialRequests: form.specialRequests || undefined,
          idempotencyKey,
          guest: {
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
          },
        },
        sessionId
      );

      const parsed = JSON.parse(res.output || '{}');
      if (!parsed.success) {
        setBookingSubmitError(parsed.error || 'Could not complete reservation. Please review your details.');
        return;
      }

      const confirmation: BookingConfirmationData = {
        bookingId: parsed.bookingId,
        bookingReference: parsed.bookingReference,
        status: parsed.status || 'PENDING',
        propertyId: parsed.propertyId || bookingDraft.propertyId,
        propertyName: parsed.propertyName || bookingDraft.propertyName,
        roomTypeName: parsed.roomTypeName || bookingDraft.roomTypeName,
        checkIn: parsed.checkIn || bookingDraft.checkIn,
        checkOut: parsed.checkOut || bookingDraft.checkOut,
        nights: parsed.nights || bookingDraft.nights,
        rooms: parsed.rooms || bookingDraft.rooms,
        adults: parsed.adults || bookingDraft.adults,
        children: parsed.children ?? bookingDraft.children,
        guestName: parsed.guestName || form.fullName,
        guestEmail: parsed.guestEmail || form.email,
        guestPhone: parsed.guestPhone || form.phone,
        specialRequests: parsed.specialRequests || form.specialRequests,
        totalAmount: parsed.totalAmount ?? bookingDraft.pricing.totalAmount,
        currency: parsed.currency || bookingDraft.pricing.currency,
        voucherUrl: parsed.voucherUrl,
      };

      setBookingDraft(null);
      setBookingConfirmation(confirmation);

      const summaryText = `Reservation submitted! Reference ${confirmation.bookingReference} for ${confirmation.roomTypeName} at ${confirmation.propertyName} (${confirmation.checkIn} to ${confirmation.checkOut}, total ${confirmation.currency} ${confirmation.totalAmount.toLocaleString()}). Status: PENDING hotel approval in My Reservations.`;
      setMessages((prev) => [
        ...prev,
        {
          id: `booking-confirm-${Date.now()}`,
          role: 'assistant',
          content: summaryText,
          toolCallsMade: ['execute_reservation'],
          bookingAction: { type: 'BOOKING_CONFIRMED', data: confirmation },
          timestamp: new Date(),
        },
      ]);

      KnowledgeApi.logVoiceTurn({
        sessionId,
        role: 'assistant',
        content: summaryText,
        propertyId: confirmation.propertyId,
      }).catch(() => {});

      if (isVoiceActive) {
        syncExternalTurn(
          'user',
          `I just submitted the booking details popup and my reservation succeeded with reference ${confirmation.bookingReference} for ${confirmation.roomTypeName} at ${confirmation.propertyName} (${confirmation.checkIn} to ${confirmation.checkOut}, total ${confirmation.currency} ${confirmation.totalAmount.toLocaleString()}). Briefly congratulate me and confirm the exact booking reference aloud.`,
          true
        );
      }
    } catch (err: any) {
      setBookingSubmitError(
        err?.response?.data?.message || err?.message || 'Reservation request failed. Please try again.'
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelBookingDetails = () => {
    setBookingDraft(null);
    setBookingSubmitError(null);
    if (isVoiceActive) {
      syncExternalTurn(
        'user',
        'I closed the booking details popup for now because I want to review or change something before booking.',
        true
      );
    }
  };

  const handleStartVoiceCall = () => {
    setShowHistory(false);
    const history = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-4)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));
    startVoiceCall(history);
  };

  const handleOpenWidget = () => {
    setIsOpen(true);
    if (!user && !isAuthLoading) {
      setIsAuthModalOpen(true);
    }
  };

  return (
    <aside aria-label="Virtual Concierge Assistant" className="fixed bottom-6 right-6 z-[9999] print:hidden">
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          onClick={handleOpenWidget}
          className="group relative flex items-center gap-3 bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-950 text-white pl-4 pr-5 py-3.5 rounded-full shadow-2xl hover:shadow-emerald-900/40 hover:scale-105 active:scale-95 transition-all duration-300 border border-emerald-600/30 cursor-pointer"
        >
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-emerald-700 flex items-center justify-center text-emerald-200">
              <Bot className="w-5 h-5" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-emerald-900 animate-pulse"></span>
          </div>
          <div className="text-left">
            <span className="text-xs font-serif font-semibold block leading-tight text-white">
              Marketplace Concierge
            </span>
            <span className="text-[10px] text-emerald-300/80 font-mono block">
              {currentProperty ? currentProperty.name : 'All Hotels & Direct Booking'}
            </span>
          </div>
        </button>
      )}

      {/* Floating Chat Window */}
      {isOpen && (
        <div
          className={`relative bg-white rounded-3xl border border-emerald-100 shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ${
            isExpanded
              ? 'w-[92vw] sm:w-[560px] h-[85vh] max-h-[750px]'
              : 'w-[90vw] sm:w-[400px] h-[560px]'
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 px-5 py-3.5 text-white flex items-center justify-between border-b border-emerald-800/60 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-800/80 border border-emerald-600/40 flex items-center justify-center text-emerald-200">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif font-semibold text-xs text-white">
                    Marketplace AI Concierge
                  </h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-emerald-800 text-emerald-200 border border-emerald-700">
                    <Sparkles className="w-2.5 h-2.5 text-emerald-300" />
                    Autonomous RAG & Agent
                  </span>
                </div>
                <p className="text-[10px] text-emerald-300/80 truncate max-w-[220px]">
                  {currentProperty ? `Browsing: ${currentProperty.name}` : 'Platform-Wide Hotel Knowledge & Booking'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-slate-300">
              {user && !isVoiceActive && voiceStatus !== 'ERROR' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHistory((prev) => !prev)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      showHistory
                        ? 'bg-emerald-700 text-white'
                        : 'hover:bg-emerald-800/60 hover:text-white'
                    }`}
                    title="Past Chats"
                  >
                    <History className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleStartNewChat}
                    className="p-1.5 rounded-lg hover:bg-emerald-800/60 hover:text-white transition-colors cursor-pointer"
                    title="Start New Chat"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg hover:bg-emerald-800/60 hover:text-white transition-colors cursor-pointer"
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-emerald-800/60 hover:text-white transition-colors cursor-pointer"
                title="Close Concierge"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Context Banner (hidden during immersive voice call canvas) */}
          {currentProperty && !isVoiceActive && voiceStatus !== 'ERROR' && (
            <div className="bg-emerald-950/90 px-4 py-1.5 border-b border-emerald-800/40 flex items-center justify-between text-[10px] shrink-0">
              <div className="flex items-center gap-1.5 text-emerald-300/90">
                <Building2 className="w-3 h-3 text-emerald-400" />
                <span className="truncate max-w-[260px]">Viewing: <strong>{currentProperty.name}</strong></span>
              </div>
              <button
                onClick={() => setCurrentProperty(null)}
                className="text-[9.5px] text-emerald-400 hover:text-white font-mono underline cursor-pointer"
              >
                Clear Focus
              </button>
            </div>
          )}

          {/* Authenticated Guest Linking Pill (hidden during immersive voice call canvas) */}
          {user && !isVoiceActive && voiceStatus !== 'ERROR' && (
            <div className="bg-emerald-50/90 px-4 py-1.5 border-b border-emerald-100 flex items-center justify-between text-[10px] text-emerald-900 shrink-0">
              <div className="flex items-center gap-1.5 truncate">
                <UserCheck className="w-3 h-3 text-emerald-700 shrink-0" />
                <span className="truncate">
                  Signed in as <strong>{user.fullName}</strong> · Bookings linked to My Reservations
                </span>
              </div>
            </div>
          )}

          {/* Guest Sign-In Gate if unauthenticated */}
          {!user ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-[#FAFBF9] space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center shadow-xs">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-xs">
                <h4 className="font-serif text-base font-semibold text-slate-900">
                  Sign in to Access AI & Voice Concierge
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Please sign in or create a guest account first so any reservation you book via chat or voice automatically appears under <strong>My Reservations</strong> for hotel approval.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                Sign In / Create Account
              </button>
            </div>
          ) : showHistory ? (
            <div className="flex-1 flex flex-col bg-[#FAFBF9] min-h-0">
              <div className="px-4 py-2.5 bg-white border-b border-emerald-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHistory(false)}
                    className="p-1 rounded-lg text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                    title="Back to active chat"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-serif font-semibold text-slate-900">
                    Your Past Chats
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/guest/chats"
                    onClick={() => setIsOpen(false)}
                    className="text-[10px] font-semibold text-emerald-700 hover:text-emerald-900 underline"
                  >
                    Full View
                  </Link>
                  <button
                    type="button"
                    onClick={handleStartNewChat}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-[10px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {loadingHistory ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Loading your past conversations...
                  </div>
                ) : pastChats.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <MessageSquare className="w-8 h-8 text-emerald-200 mx-auto" />
                    <p className="text-xs font-medium text-slate-600">No saved conversations yet</p>
                    <p className="text-[11px] text-slate-400 px-6">
                      Your text and voice concierge chats will automatically appear here.
                    </p>
                  </div>
                ) : (
                  pastChats.map((chat) => {
                    const isCurrent = chat.sessionId === sessionId;
                    return (
                      <div
                        key={chat._id}
                        onClick={() => loadSessionIntoWidget(chat.sessionId)}
                        className={`group p-3 rounded-xl border transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-emerald-50/90 border-emerald-300 shadow-xs'
                            : 'bg-white border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                  chat.channel === 'VOICE'
                                    ? 'bg-violet-100 text-violet-700'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {chat.channel === 'VOICE' ? <Mic className="w-2.5 h-2.5" /> : <MessageSquare className="w-2.5 h-2.5" />}
                                {chat.channel}
                              </span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-800 text-white text-[9px] font-semibold">
                                  Active
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400 ml-auto shrink-0">
                                {new Date(chat.lastActivityAt).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {chat.title}
                            </p>
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                              {chat.lastMessagePreview}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                              <span>{chat.messageCount} messages</span>
                              {chat.property?.name && (
                                <>
                                  <span>•</span>
                                  <span className="truncate text-emerald-700 font-medium">
                                    {chat.property.name}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeletePastChat(e, chat.sessionId)}
                            className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                            title="Delete conversation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : isVoiceActive || voiceStatus === 'ERROR' ? (
            <VoiceCallOverlay
              voiceStatus={voiceStatus}
              isMuted={isMuted}
              turnMode={turnMode}
              noiseGuard={noiseGuard}
              isPushToTalkActive={isPushToTalkActive}
              activeToolName={activeToolName}
              voiceError={voiceError}
              audioLevel={audioLevel}
              isAudioPlaybackBlocked={isAudioPlaybackBlocked}
              onUnlockAudio={unlockAudioPlayback}
              propertyName={currentProperty?.name}
              onToggleMute={toggleMute}
              onSetTurnMode={setTurnMode}
              onSetNoiseGuard={setNoiseGuard}
              onStartPushToTalk={startPushToTalk}
              onStopPushToTalk={stopPushToTalk}
              onInterrupt={interruptAssistant}
              onEndCall={() => {
                setBookingDraft(null);
                setBookingConfirmation(null);
                endVoiceCall();
              }}
              onRetryCall={() => {
                endVoiceCall();
                window.setTimeout(() => handleStartVoiceCall(), 150);
              }}
              bookingDraft={bookingDraft}
              submittingBooking={submittingBooking}
              bookingSubmitError={bookingSubmitError}
              onSubmitBookingDetails={handleSubmitBookingDetails}
              onCancelBookingDetails={handleCancelBookingDetails}
              bookingConfirmation={bookingConfirmation}
              onCloseConfirmation={() => setBookingConfirmation(null)}
              onNavigateReservations={() => {
                setBookingConfirmation(null);
                endVoiceCall();
                setIsOpen(false);
              }}
            />
          ) : (
            <>
          {hydratingSession && (
            <div className="bg-emerald-50 px-4 py-1 text-[10px] text-emerald-800 border-b border-emerald-100 flex items-center gap-1.5 shrink-0">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Restoring conversation history...</span>
            </div>
          )}

          {/* Messages Stream (Saved Text & Voice Session History) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFBF9]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-emerald-800 text-white rounded-br-xs shadow-xs'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs shadow-xs'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.content}</div>

                  {/* Tool Calls Executed by LangGraph */}
                  {m.toolCallsMade && m.toolCallsMade.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                      {m.toolCallsMade.map((tc, tIdx) => (
                        <span
                          key={tIdx}
                          className="inline-flex items-center gap-1 text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          {tc}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Attached Citations */}
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                      <div className="text-[9px] font-semibold text-emerald-800 flex items-center gap-1 uppercase tracking-wider">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Verified Source Policy:</span>
                      </div>
                      {m.citations.map((c, idx) => (
                        <div
                          key={idx}
                          className="text-[9.5px] text-slate-500 bg-slate-50 p-1.5 rounded-lg border border-slate-100"
                        >
                          <span className="font-semibold text-slate-700">{c.title}</span>
                          <span className="block italic text-[9px] mt-0.5 text-slate-600">
                            "{c.snippet}"
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Booking Confirmation / Pending Banner */}
                  {(m.toolCallsMade?.includes('execute_reservation') ||
                    m.bookingAction?.type === 'BOOKING_CONFIRMED' ||
                    m.content.includes('pending confirmation')) && (
                    <div className="mt-2.5 p-2.5 bg-amber-50/90 rounded-xl border border-amber-200/90 text-slate-800 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-amber-900 font-semibold text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>Pending Hotel Approval</span>
                      </div>
                      <p className="text-[10px] text-slate-600 leading-normal">
                        Your reservation is registered as <strong>PENDING</strong> and has been submitted to the front desk.
                      </p>
                      <Link
                        to="/guest/bookings"
                        onClick={() => setIsOpen(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-[10px] font-semibold transition-colors"
                      >
                        <span>View in My Reservations</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    </div>
                  )}
                </div>

                <span className="text-[9px] font-mono text-slate-400 mt-1 px-1">
                  {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200/80 p-2.5 rounded-2xl max-w-[80%]">
                <RefreshCw className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
                <span>Consulting marketplace hotel intelligence & booking tools...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggested Prompts */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
                Ask:
              </span>
              {suggestedPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(prompt)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-emerald-800 hover:border-emerald-300 shrink-0 transition-colors text-[10px] cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div className="p-2.5 bg-white border-t border-slate-200 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder={
                  currentProperty
                    ? `Ask about ${currentProperty.name} or any stay...`
                    : 'Discover stays, ask policies, check dates, or book...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 focus:border-emerald-700 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={handleStartVoiceCall}
                disabled={voiceStatus === 'CONNECTING'}
                title="Start Live Voice Call with Marin"
                className="p-2 rounded-xl border bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800 transition-all cursor-pointer shrink-0"
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white disabled:opacity-50 transition-all cursor-pointer shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
            </>
          )}
          {/* Text-mode Interactive Booking Popups (if triggered outside voice call) */}
          {!isVoiceActive && voiceStatus !== 'ERROR' && (
            <BookingPopups
              bookingDraft={bookingDraft}
              submittingBooking={submittingBooking}
              bookingSubmitError={bookingSubmitError}
              onSubmitBookingDetails={handleSubmitBookingDetails}
              onCancelBookingDetails={handleCancelBookingDetails}
              bookingConfirmation={bookingConfirmation}
              onCloseConfirmation={() => setBookingConfirmation(null)}
              onNavigateReservations={() => {
                setBookingConfirmation(null);
                setIsOpen(false);
              }}
              dismissLabel="Back to Chat"
            />
          )}
        </div>
      )}

      {/* Concierge Auth Gate Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsAuthModalOpen(false);
          setIsOpen(true);
        }}
        title="Sign in to chat & book with Concierge"
        subtitle="Sign in so your text and voice reservations automatically appear under My Reservations."
      />
    </aside>
  );
};
