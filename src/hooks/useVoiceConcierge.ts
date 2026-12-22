import { useState, useRef, useCallback, useEffect } from 'react';
import { KnowledgeApi } from '../api/knowledge';
import {
  isValidSpokenTranscript,
  type VoiceTurnMode,
} from '../utils/voiceTranscriptFilter';

export type { VoiceTurnMode };
export { isValidSpokenTranscript };

export type VoiceStatus =
  | 'IDLE'
  | 'CONNECTING'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'TOOL_RUNNING'
  | 'ERROR';

export interface BookingDetailsDraft {
  propertyId: string;
  propertyName: string;
  propertyCity?: string;
  roomTypeId: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms: number;
  adults: number;
  children: number;
  promoCode?: string;
  specialRequests?: string;
  pricing: {
    subtotal: number;
    discount: number;
    taxAmount: number;
    totalAmount: number;
    currency: string;
  };
  guest: {
    fullName: string;
    email: string;
    phone: string;
  };
}

export interface BookingConfirmationData {
  bookingId?: string;
  bookingReference: string;
  status: string;
  propertyId?: string;
  propertyName: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms?: number;
  adults?: number;
  children?: number;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  specialRequests?: string;
  subtotal?: number;
  discount?: number;
  taxAmount?: number;
  totalAmount: number;
  currency: string;
  voucherUrl?: string;
}

export interface VoiceBookingAction {
  type:
    | 'ROOMS_AVAILABLE'
    | 'QUOTE_GENERATED'
    | 'BOOKING_DETAILS_REQUIRED'
    | 'BOOKING_CONFIRMED'
    | 'BOOKING_CANCELLED'
    | 'GENERAL';
  data?: any;
}

interface UseVoiceConciergeOptions {
  sessionId: string;
  propertyId?: string;
  propertyName?: string;
  onTranscriptCommit: (turn: {
    role: 'user' | 'assistant';
    content: string;
    toolCallsMade?: string[];
    bookingAction?: VoiceBookingAction;
  }) => void;
  onBookingDetailsRequest?: (draft: BookingDetailsDraft) => void;
  onBookingConfirmed?: (confirmation: BookingConfirmationData) => void;
}

const TOOL_EXECUTION_TIMEOUT_MS = 25000;
const GATE_TIMEOUT_MS = 1800;
const MIC_REOPEN_DELAY_MS = 450;
const PTT_TAIL_DELAY_MS = 260;
const AUDIO_START_GRACE_MS = 350;
const RESPONSE_START_WATCHDOG_MS = 5500;
const SPEAKING_WATCHDOG_MS = 35000;
const TRANSCRIPTION_WAIT_TIMEOUT_MS = 4500;
const DISCONNECT_GRACE_MS = 4000;

export function useVoiceConcierge({
  sessionId,
  propertyId,
  propertyName,
  onTranscriptCommit,
  onBookingDetailsRequest,
  onBookingConfirmed,
}: UseVoiceConciergeOptions) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('IDLE');
  const [isMuted, setIsMuted] = useState(false);
  const [turnMode, setTurnModeState] = useState<VoiceTurnMode>('HANDS_FREE');
  // Barge-in is ON by default (noiseGuard = false); users on loud speakers can toggle Noise Shield ON
  const [noiseGuard, setNoiseGuardState] = useState(false);
  const [isPushToTalkActive, setIsPushToTalkActive] = useState(false);
  const [activeToolName, setActiveToolName] = useState<string | null>(null);
  const [liveUserTranscript, setLiveUserTranscript] = useState('');
  const [liveAssistantTranscript, setLiveAssistantTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isAudioPlaybackBlocked, setIsAudioPlaybackBlocked] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const activeSessionIdRef = useRef<string>(sessionId);
  const propertyIdRef = useRef<string | undefined>(propertyId);
  const propertyNameRef = useRef<string | undefined>(propertyName);
  const lastSyncedPropertyIdRef = useRef<string | undefined>(propertyId);

  useEffect(() => {
    propertyIdRef.current = propertyId;
    propertyNameRef.current = propertyName;
  }, [propertyId, propertyName]);

  // Authoritative refs to prevent stale closures inside WebRTC callbacks
  const voiceStatusRef = useRef<VoiceStatus>('IDLE');
  const isMutedRef = useRef<boolean>(false);
  const turnModeRef = useRef<VoiceTurnMode>('HANDS_FREE');
  const noiseGuardRef = useRef<boolean>(false);
  const isPushToTalkActiveRef = useRef<boolean>(false);
  const isClosingIntentionallyRef = useRef<boolean>(false);

  // Response, audio playback, gating, and parallel tool orchestration refs
  const activeToolCountRef = useRef<number>(0);
  const pendingToolCallIdsRef = useRef<Set<string>>(new Set());
  const needsResponseAfterToolsRef = useRef<boolean>(false);
  const pendingUserResponseRef = useRef<boolean>(false);
  const responseProducedOutputRef = useRef<boolean>(false);
  const emptyRetryCountRef = useRef<number>(0);
  const isAudioPlayingRef = useRef<boolean>(false);
  const isGatingRef = useRef<boolean>(false);
  const responseHadAudioRef = useRef<boolean>(false);
  const activeResponseIdRef = useRef<string | null>(null);
  const activeToolNameRef = useRef<string | null>(null);
  const speechStartedAtRef = useRef<number>(0);
  const gateSeqRef = useRef<number>(0);
  const recentTurnsRef = useRef<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const lastAssistantSpeechRef = useRef<{ text: string; endedAt: number }>({ text: '', endedAt: 0 });

  // Web Audio metering refs (strictly local mic only — NEVER attach remote WebRTC stream to AudioContext)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const meterRafRef = useRef<number | null>(null);

  // Timers
  const micReopenTimerRef = useRef<number | null>(null);
  const pttTailTimerRef = useRef<number | null>(null);
  const audioStartGraceTimerRef = useRef<number | null>(null);
  const responseStartTimerRef = useRef<number | null>(null);
  const speakingWatchdogTimerRef = useRef<number | null>(null);
  const transcriptionWaitTimerRef = useRef<number | null>(null);
  const disconnectGraceTimerRef = useRef<number | null>(null);

  // Per-turn transcript & tool tracking
  const pendingToolsRef = useRef<string[]>([]);
  const pendingActionRef = useRef<VoiceBookingAction | undefined>(undefined);
  const assistantTranscriptRef = useRef<string>('');
  const activeTranscriptChannelRef = useRef<'output_audio' | 'audio' | 'output_text' | null>(null);
  const handledCallIdsRef = useRef<Set<string>>(new Set());
  const seenUserItemIdsRef = useRef<Set<string>>(new Set());
  const seenAssistantItemIdsRef = useRef<Set<string>>(new Set());

  const onTranscriptCommitRef = useRef(onTranscriptCommit);
  useEffect(() => {
    onTranscriptCommitRef.current = onTranscriptCommit;
  }, [onTranscriptCommit]);

  const onBookingDetailsRequestRef = useRef(onBookingDetailsRequest);
  useEffect(() => {
    onBookingDetailsRequestRef.current = onBookingDetailsRequest;
  }, [onBookingDetailsRequest]);

  const onBookingConfirmedRef = useRef(onBookingConfirmed);
  useEffect(() => {
    onBookingConfirmedRef.current = onBookingConfirmed;
  }, [onBookingConfirmed]);

  const clearTimer = (ref: React.MutableRefObject<number | null>) => {
    if (ref.current !== null) {
      window.clearTimeout(ref.current);
      ref.current = null;
    }
  };

  const clearAllTimers = useCallback(() => {
    clearTimer(micReopenTimerRef);
    clearTimer(pttTailTimerRef);
    clearTimer(audioStartGraceTimerRef);
    clearTimer(responseStartTimerRef);
    clearTimer(speakingWatchdogTimerRef);
    clearTimer(transcriptionWaitTimerRef);
    clearTimer(disconnectGraceTimerRef);
  }, []);

  const sendDataEvent = useCallback((payload: Record<string, any>): boolean => {
    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const setMicTracksEnabled = useCallback((enabled: boolean) => {
    const stream = micStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = enabled;
    });
  }, []);

  const syncMicTrackEnabled = useCallback(
    (delayReopen = false) => {
      const stream = micStreamRef.current;
      if (!stream) return;

      const isConnectPending =
        voiceStatusRef.current === 'CONNECTING' ||
        voiceStatusRef.current === 'IDLE' ||
        voiceStatusRef.current === 'ERROR';

      // Under Noise Shield, mute mic ONLY while Marin is actively gating/thinking-for-response/speaking/running tools
      // (NOT immediately on speech_stopped before transcription completes, so trailing words are never clipped)
      const blockedByBusyState =
        turnModeRef.current === 'HANDS_FREE' &&
        noiseGuardRef.current &&
        (isAudioPlayingRef.current ||
          isGatingRef.current ||
          activeToolCountRef.current > 0 ||
          activeResponseIdRef.current !== null ||
          voiceStatusRef.current === 'SPEAKING' ||
          voiceStatusRef.current === 'TOOL_RUNNING');

      const shouldEnable =
        !isConnectPending &&
        !isMutedRef.current &&
        (turnModeRef.current === 'PUSH_TO_TALK'
          ? isPushToTalkActiveRef.current
          : !blockedByBusyState);

      clearTimer(micReopenTimerRef);

      if (!shouldEnable) {
        setMicTracksEnabled(false);
        return;
      }

      if (delayReopen && turnModeRef.current === 'HANDS_FREE' && noiseGuardRef.current) {
        micReopenTimerRef.current = window.setTimeout(() => {
          micReopenTimerRef.current = null;
          // Re-verify session is still free and listening before reopening mic
          const stillReady =
            !isMutedRef.current &&
            turnModeRef.current === 'HANDS_FREE' &&
            voiceStatusRef.current === 'LISTENING' &&
            !isAudioPlayingRef.current &&
            !isGatingRef.current &&
            activeToolCountRef.current === 0 &&
            activeResponseIdRef.current === null;
          if (!stillReady) return;

          // Flush any residual echo/silence sitting in OpenAI's server input buffer before listening
          sendDataEvent({ type: 'input_audio_buffer.clear' });
          setMicTracksEnabled(true);
        }, MIC_REOPEN_DELAY_MS);
        return;
      }

      setMicTracksEnabled(true);
    },
    [sendDataEvent, setMicTracksEnabled]
  );

  const updateVoiceStatus = useCallback(
    (nextStatus: VoiceStatus, delayMicReopen = false) => {
      voiceStatusRef.current = nextStatus;
      setVoiceStatus(nextStatus);
      syncMicTrackEnabled(delayMicReopen);
    },
    [syncMicTrackEnabled]
  );

  const stopAudioMeter = useCallback(() => {
    if (meterRafRef.current !== null) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    micAnalyserRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startAudioMeter = useCallback(() => {
    if (meterRafRef.current !== null) return;
    let lastEmit = 0;
    const buf = new Uint8Array(64);
    const tick = (now: number) => {
      meterRafRef.current = requestAnimationFrame(tick);
      if (now - lastEmit < 50) return; // ~20fps smooth orb reactivity
      lastEmit = now;

      // When Marin is speaking, animate the orb organically without attaching an AnalyserNode
      // to the remote WebRTC MediaStream (which mutes <audio> output in Chrome/Safari).
      if (voiceStatusRef.current === 'SPEAKING') {
        const wave =
          0.38 +
          0.26 * Math.sin(now * 0.0085) +
          0.18 * Math.sin(now * 0.019 + 1.3) +
          0.12 * Math.cos(now * 0.013);
        setAudioLevel(Number(Math.max(0.12, Math.min(0.95, wave)).toFixed(3)));
        return;
      }

      const activeAnalyser = !isMutedRef.current && micAnalyserRef.current ? micAnalyserRef.current : null;
      if (!activeAnalyser) {
        setAudioLevel(0);
        return;
      }

      activeAnalyser.getByteTimeDomainData(buf);
      let sumSq = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      const scaled = Math.min(1, rms * 3.8);
      setAudioLevel(scaled < 0.03 ? 0 : Number(scaled.toFixed(3)));
    };
    meterRafRef.current = requestAnimationFrame(tick);
  }, []);

  const attachMicToAnalyser = useCallback(
    (stream: MediaStream) => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        src.connect(analyser);
        micAnalyserRef.current = analyser;
        startAudioMeter();
      } catch {
        // Non-critical visual enhancement
        startAudioMeter();
      }
    },
    [startAudioMeter]
  );

  const cleanupConnection = useCallback(() => {
    clearAllTimers();
    stopAudioMeter();

    try {
      dcRef.current?.close();
    } catch {
      // ignore
    }
    dcRef.current = null;

    try {
      pcRef.current?.close();
    } catch {
      // ignore
    }
    pcRef.current = null;

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (audioElRef.current) {
      audioElRef.current.srcObject = null;
      audioElRef.current.remove();
      audioElRef.current = null;
    }

    gateSeqRef.current += 1;
    recentTurnsRef.current = [];
    activeToolCountRef.current = 0;
    pendingToolCallIdsRef.current.clear();
    needsResponseAfterToolsRef.current = false;
    pendingUserResponseRef.current = false;
    responseProducedOutputRef.current = false;
    emptyRetryCountRef.current = 0;
    isAudioPlayingRef.current = false;
    isGatingRef.current = false;
    responseHadAudioRef.current = false;
    activeResponseIdRef.current = null;
    activeToolNameRef.current = null;
    speechStartedAtRef.current = 0;
    isPushToTalkActiveRef.current = false;
    pendingToolsRef.current = [];
    pendingActionRef.current = undefined;
    assistantTranscriptRef.current = '';
    activeTranscriptChannelRef.current = null;
    handledCallIdsRef.current.clear();
    seenUserItemIdsRef.current.clear();
    seenAssistantItemIdsRef.current.clear();
    lastAssistantSpeechRef.current = { text: '', endedAt: 0 };

    setIsPushToTalkActive(false);
    setLiveUserTranscript('');
    setLiveAssistantTranscript('');
    setActiveToolName(null);
    setIsAudioPlaybackBlocked(false);
    isMutedRef.current = false;
    setIsMuted(false);
  }, [clearAllTimers, stopAudioMeter]);

  useEffect(() => {
    return () => {
      isClosingIntentionallyRef.current = true;
      cleanupConnection();
    };
  }, [cleanupConnection]);

  // Keep OpenAI Realtime instructions synchronized if the guest navigates to another property mid-call
  useEffect(() => {
    const isConnected =
      dcRef.current?.readyState === 'open' &&
      voiceStatusRef.current !== 'IDLE' &&
      voiceStatusRef.current !== 'ERROR' &&
      voiceStatusRef.current !== 'CONNECTING';

    if (!isConnected || propertyId === lastSyncedPropertyIdRef.current) return;
    lastSyncedPropertyIdRef.current = propertyId;

    KnowledgeApi.getVoiceContextUpdate(propertyId)
      .then((ctx) => {
        if (dcRef.current?.readyState !== 'open') return;
        propertyNameRef.current = ctx.propertyName;
        sendDataEvent({
          type: 'session.update',
          session: {
            type: 'realtime',
            instructions: ctx.instructions,
          },
        });
      })
      .catch(() => {
        // Ignore transient context update errors
      });
  }, [propertyId, sendDataEvent]);

  const commitAssistantTurn = useCallback(
    (rawText: string, dedupKey: string | undefined, activeSessionId: string) => {
      const finalText = rawText.trim();
      if (!finalText) return;
      if (dedupKey && seenAssistantItemIdsRef.current.has(dedupKey)) return;
      if (dedupKey) seenAssistantItemIdsRef.current.add(dedupKey);

      const toolsMade = [...pendingToolsRef.current];
      const action = pendingActionRef.current;
      pendingToolsRef.current = [];
      pendingActionRef.current = undefined;

      lastAssistantSpeechRef.current = { text: finalText, endedAt: Date.now() };
      recentTurnsRef.current = [
        ...recentTurnsRef.current.slice(-5),
        { role: 'assistant', content: finalText },
      ];

      onTranscriptCommitRef.current({
        role: 'assistant',
        content: finalText,
        toolCallsMade: toolsMade.length > 0 ? toolsMade : undefined,
        bookingAction: action,
      });

      KnowledgeApi.logVoiceTurn({
        sessionId: activeSessionId,
        role: 'assistant',
        content: finalText,
        propertyId: propertyIdRef.current,
      }).catch(() => {});
    },
    []
  );

  /**
   * Reliable response.create dispatcher with explicit audio modality & 5.5s response-start watchdog
   * so Marin never silently stalls in THINKING/LISTENING without answering.
   */
  const requestModelResponse = useCallback(
    (overrideResponse?: Record<string, any>) => {
      if (dcRef.current?.readyState !== 'open') {
        updateVoiceStatus('LISTENING', true);
        return false;
      }

      const payload: Record<string, any> = {
        type: 'response.create',
        response: {
          output_modalities: ['audio'],
          ...(overrideResponse || {}),
        },
      };

      const sent = sendDataEvent(payload);
      if (!sent) {
        updateVoiceStatus('LISTENING', true);
        return false;
      }

      clearTimer(responseStartTimerRef);
      responseStartTimerRef.current = window.setTimeout(() => {
        responseStartTimerRef.current = null;
        if (
          dcRef.current?.readyState === 'open' &&
          voiceStatusRef.current === 'THINKING' &&
          activeResponseIdRef.current === null &&
          activeToolCountRef.current === 0 &&
          !isAudioPlayingRef.current &&
          !isGatingRef.current
        ) {
          if (emptyRetryCountRef.current < 1) {
            emptyRetryCountRef.current += 1;
            sendDataEvent({
              type: 'response.create',
              response: { output_modalities: ['audio'] },
            });
          } else {
            updateVoiceStatus('LISTENING', true);
          }
        }
      }, RESPONSE_START_WATCHDOG_MS);

      return true;
    },
    [sendDataEvent, updateVoiceStatus]
  );

  const maybeDispatchPostToolResponse = useCallback(() => {
    if (
      (needsResponseAfterToolsRef.current || pendingUserResponseRef.current) &&
      activeToolCountRef.current === 0 &&
      pendingToolCallIdsRef.current.size === 0 &&
      activeResponseIdRef.current === null &&
      !isGatingRef.current
    ) {
      needsResponseAfterToolsRef.current = false;
      pendingUserResponseRef.current = false;
      emptyRetryCountRef.current = 0;
      updateVoiceStatus('THINKING');
      requestModelResponse();
    }
  }, [requestModelResponse, updateVoiceStatus]);

  const handleServerEvent = useCallback(
    async (event: any, activeSessionId: string) => {
      if (!event || !event.type) return;

      switch (event.type) {
        case 'input_audio_buffer.speech_started': {
          const canBargeIn = turnModeRef.current === 'HANDS_FREE' && !noiseGuardRef.current;

          // Under Noise Shield, ignore spurious speech events while Marin is busy
          if (
            !canBargeIn &&
            (isAudioPlayingRef.current ||
              activeToolCountRef.current > 0 ||
              activeResponseIdRef.current !== null ||
              isGatingRef.current)
          ) {
            break;
          }

          // Natural voice barge-in: user spoke while Marin was answering -> stop Marin immediately & listen
          if (
            canBargeIn &&
            (isAudioPlayingRef.current ||
              activeResponseIdRef.current !== null ||
              voiceStatusRef.current === 'SPEAKING')
          ) {
            clearTimer(audioStartGraceTimerRef);
            clearTimer(speakingWatchdogTimerRef);
            clearTimer(transcriptionWaitTimerRef);

            if (activeResponseIdRef.current !== null) {
              sendDataEvent({ type: 'response.cancel' });
            }
            sendDataEvent({ type: 'output_audio_buffer.clear' });

            // Preserve what Marin was saying so echo-guard can still detect speaker feedback
            if (assistantTranscriptRef.current.trim()) {
              lastAssistantSpeechRef.current = {
                text: assistantTranscriptRef.current.trim(),
                endedAt: Date.now(),
              };
            } else {
              lastAssistantSpeechRef.current = {
                ...lastAssistantSpeechRef.current,
                endedAt: Date.now(),
              };
            }

            isAudioPlayingRef.current = false;
            responseHadAudioRef.current = false;
            activeResponseIdRef.current = null;
            setLiveAssistantTranscript('');
          }

          speechStartedAtRef.current = Date.now();
          setLiveUserTranscript('');
          if (activeToolCountRef.current === 0) {
            updateVoiceStatus('LISTENING');
          }
          break;
        }

        case 'input_audio_buffer.speech_stopped':
          if (
            turnModeRef.current === 'HANDS_FREE' &&
            !isAudioPlayingRef.current &&
            activeToolCountRef.current === 0 &&
            activeResponseIdRef.current === null
          ) {
            // Immediately signal processing so the user knows Marin heard them and won't repeat
            updateVoiceStatus('THINKING');
            // Safety recovery if server noise reduction drops a tiny snippet without emitting a transcription event
            clearTimer(transcriptionWaitTimerRef);
            transcriptionWaitTimerRef.current = window.setTimeout(() => {
              transcriptionWaitTimerRef.current = null;
              if (
                voiceStatusRef.current === 'THINKING' &&
                !isGatingRef.current &&
                !isAudioPlayingRef.current &&
                activeResponseIdRef.current === null &&
                activeToolCountRef.current === 0
              ) {
                updateVoiceStatus('LISTENING', true);
              }
            }, TRANSCRIPTION_WAIT_TIMEOUT_MS);
          }
          break;

        case 'conversation.item.input_audio_transcription.delta':
          if (
            typeof event.delta === 'string' &&
            (!noiseGuardRef.current || (!isAudioPlayingRef.current && activeResponseIdRef.current === null))
          ) {
            setLiveUserTranscript((prev) => prev + event.delta);
          }
          break;

        case 'conversation.item.input_audio_transcription.failed':
          clearTimer(transcriptionWaitTimerRef);
          speechStartedAtRef.current = 0;
          setLiveUserTranscript('');
          if (
            !isGatingRef.current &&
            activeToolCountRef.current === 0 &&
            !isAudioPlayingRef.current &&
            activeResponseIdRef.current === null
          ) {
            updateVoiceStatus('LISTENING', true);
          }
          break;

        case 'conversation.item.input_audio_transcription.completed': {
          clearTimer(transcriptionWaitTimerRef);
          const itemId = event.item_id as string | undefined;
          const rawText = event.transcript || '';
          const durationMs = speechStartedAtRef.current ? Date.now() - speechStartedAtRef.current : 0;
          speechStartedAtRef.current = 0;
          setLiveUserTranscript('');

          if (itemId && seenUserItemIdsRef.current.has(itemId)) break;

          const canBargeIn = turnModeRef.current === 'HANDS_FREE' && !noiseGuardRef.current;

          // Under Noise Shield, drop stray/echo transcriptions while Marin is speaking or running tools
          if (
            !canBargeIn &&
            (isAudioPlayingRef.current ||
              activeResponseIdRef.current !== null ||
              activeToolCountRef.current > 0 ||
              voiceStatusRef.current === 'SPEAKING' ||
              voiceStatusRef.current === 'TOOL_RUNNING')
          ) {
            break;
          }

          if (
            !isValidSpokenTranscript(
              rawText,
              durationMs,
              turnModeRef.current,
              lastAssistantSpeechRef.current
            )
          ) {
            if (!isGatingRef.current && voiceStatusRef.current === 'THINKING') {
              updateVoiceStatus('LISTENING', true);
            }
            break;
          }
          if (itemId) seenUserItemIdsRef.current.add(itemId);

          // If a valid barge-in transcript finished while Marin's previous response was still winding down, cancel it now
          if (
            canBargeIn &&
            (isAudioPlayingRef.current ||
              activeResponseIdRef.current !== null ||
              voiceStatusRef.current === 'SPEAKING')
          ) {
            clearTimer(audioStartGraceTimerRef);
            clearTimer(speakingWatchdogTimerRef);
            if (activeResponseIdRef.current !== null) {
              sendDataEvent({ type: 'response.cancel' });
            }
            sendDataEvent({ type: 'output_audio_buffer.clear' });
            isAudioPlayingRef.current = false;
            responseHadAudioRef.current = false;
            activeResponseIdRef.current = null;
            setLiveAssistantTranscript('');
          }

          const text = rawText.trim();
          const historyForGate = recentTurnsRef.current.slice(-6);
          recentTurnsRef.current = [...historyForGate.slice(-5), { role: 'user', content: text }];

          onTranscriptCommitRef.current({ role: 'user', content: text });
          KnowledgeApi.logVoiceTurn({
            sessionId: activeSessionId,
            role: 'user',
            content: text,
            propertyId: propertyIdRef.current,
          }).catch(() => {});

          // If a tool call is currently mid-flight, let it finish submitting function_call_output first;
          // OpenAI will respond to both the tool output and this new user utterance in the post-tool response.
          if (activeToolCountRef.current > 0) {
            needsResponseAfterToolsRef.current = true;
            break;
          }

          // Lock into THINKING while domain guardrail checks the turn
          const myGateSeq = ++gateSeqRef.current;
          isGatingRef.current = true;
          emptyRetryCountRef.current = 0;
          updateVoiceStatus('THINKING');

          let verdict: { allowed: boolean; route: string; refusalText?: string } = {
            allowed: true,
            route: 'PROPERTY_INQUIRY',
          };

          try {
            const gatePromise = KnowledgeApi.gateVoiceTurn({
              transcript: text,
              history: historyForGate,
              propertyId: propertyIdRef.current,
              propertyName: propertyNameRef.current,
              sessionId: activeSessionId,
            });
            const timeoutPromise = new Promise<{ allowed: boolean; route: string; refusalText?: string }>(
              (resolve) =>
                window.setTimeout(
                  () => resolve({ allowed: true, route: 'TIMEOUT_FALLBACK' }),
                  GATE_TIMEOUT_MS
                )
            );
            verdict = await Promise.race([gatePromise, timeoutPromise]);
          } catch {
            // Fall through to model system guardrail if gate call fails transiently
          } finally {
            if (myGateSeq === gateSeqRef.current) {
              isGatingRef.current = false;
            }
          }

          // If another response or tool started while gating, QUEUE a follow-up instead of dropping this turn!
          if (dcRef.current?.readyState !== 'open') {
            updateVoiceStatus('LISTENING', true);
            break;
          }
          if (myGateSeq !== gateSeqRef.current) {
            // Another newer gate took over — if it's not gating/responding, trigger response for this turn
            if (!isGatingRef.current && activeResponseIdRef.current === null && activeToolCountRef.current === 0) {
              requestModelResponse();
            }
            break;
          }
          if (activeResponseIdRef.current !== null || activeToolCountRef.current > 0) {
            pendingUserResponseRef.current = true;
            break;
          }

          // Clear server input buffer right before requesting model speech so no residual noise leaks in
          if (turnModeRef.current === 'HANDS_FREE' && noiseGuardRef.current) {
            sendDataEvent({ type: 'input_audio_buffer.clear' });
          }

          if (!verdict.allowed) {
            requestModelResponse({
              tool_choice: 'none',
              instructions: `Speak ONLY this exact polite refusal sentence word-for-word and stop immediately: "${(
                verdict.refusalText ||
                'I apologize, I am strictly your Hotel Marketplace Concierge and can only assist with hotels, property policies, and bookings.'
              ).replace(/"/g, "'")}"`,
            });
          } else {
            requestModelResponse();
          }
          break;
        }

        case 'response.created':
          clearTimer(transcriptionWaitTimerRef);
          clearTimer(responseStartTimerRef);
          clearTimer(audioStartGraceTimerRef);
          clearTimer(speakingWatchdogTimerRef);
          activeResponseIdRef.current = event.response?.id || 'active';
          responseHadAudioRef.current = false;
          responseProducedOutputRef.current = false;
          assistantTranscriptRef.current = '';
          activeTranscriptChannelRef.current = null;
          setLiveAssistantTranscript('');
          setVoiceError(null);
          if (activeToolCountRef.current === 0) {
            updateVoiceStatus('THINKING');
          }
          break;

        case 'response.output_item.added':
          if (event.item?.type === 'function_call' && event.item?.call_id) {
            responseProducedOutputRef.current = true;
            pendingToolCallIdsRef.current.add(event.item.call_id);
          }
          break;

        case 'output_audio_buffer.started':
          clearTimer(audioStartGraceTimerRef);
          clearTimer(responseStartTimerRef);
          clearTimer(speakingWatchdogTimerRef);
          isAudioPlayingRef.current = true;
          responseHadAudioRef.current = true;
          responseProducedOutputRef.current = true;
          updateVoiceStatus('SPEAKING');
          break;

        case 'output_audio_buffer.stopped':
        case 'output_audio_buffer.cleared':
          clearTimer(audioStartGraceTimerRef);
          clearTimer(speakingWatchdogTimerRef);
          isAudioPlayingRef.current = false;
          lastAssistantSpeechRef.current = {
            ...lastAssistantSpeechRef.current,
            endedAt: Date.now(),
          };
          if (pendingUserResponseRef.current && activeResponseIdRef.current === null && activeToolCountRef.current === 0) {
            maybeDispatchPostToolResponse();
            break;
          }
          if (
            activeToolCountRef.current === 0 &&
            pendingToolCallIdsRef.current.size === 0 &&
            activeResponseIdRef.current === null &&
            !isGatingRef.current &&
            speechStartedAtRef.current === 0
          ) {
            updateVoiceStatus('LISTENING', true);
          }
          break;

        case 'response.output_audio.delta':
          responseHadAudioRef.current = true;
          responseProducedOutputRef.current = true;
          break;

        case 'response.output_audio_transcript.delta':
        case 'response.audio_transcript.delta':
        case 'response.output_text.delta': {
          const channel =
            event.type === 'response.output_audio_transcript.delta'
              ? 'output_audio'
              : event.type === 'response.output_text.delta'
              ? 'output_text'
              : 'audio';
          if (
            activeTranscriptChannelRef.current &&
            activeTranscriptChannelRef.current !== channel
          ) {
            break;
          }
          activeTranscriptChannelRef.current = channel;
          responseProducedOutputRef.current = true;
          if (channel !== 'output_text') {
            responseHadAudioRef.current = true;
          }
          if (typeof event.delta === 'string') {
            if (activeToolCountRef.current === 0) {
              updateVoiceStatus('SPEAKING');
            }
            assistantTranscriptRef.current += event.delta;
            setLiveAssistantTranscript(assistantTranscriptRef.current);
          }
          break;
        }

        case 'response.output_audio_transcript.done':
        case 'response.audio_transcript.done':
        case 'response.output_text.done': {
          const channel =
            event.type === 'response.output_audio_transcript.done'
              ? 'output_audio'
              : event.type === 'response.output_text.done'
              ? 'output_text'
              : 'audio';
          if (
            activeTranscriptChannelRef.current &&
            activeTranscriptChannelRef.current !== channel
          ) {
            break;
          }
          const finalText = event.transcript || event.text || assistantTranscriptRef.current || '';
          const dedupKey = event.item_id || event.response_id || activeResponseIdRef.current || undefined;
          assistantTranscriptRef.current = '';
          setLiveAssistantTranscript('');
          commitAssistantTurn(finalText, dedupKey, activeSessionId);
          break;
        }

        case 'response.done': {
          clearTimer(responseStartTimerRef);
          activeResponseIdRef.current = null;
          const respStatus = event.response?.status;
          const hadAnyOutput =
            responseProducedOutputRef.current ||
            responseHadAudioRef.current ||
            (Array.isArray(event.response?.output) && event.response.output.length > 0);

          if (respStatus === 'failed') {
            const errMsg =
              event.response?.status_details?.error?.message ||
              'Voice response interrupted by a connection error.';
            setVoiceError(errMsg);
          }

          // Flush any partial transcript left over from cancelled/incomplete turns
          if (assistantTranscriptRef.current.trim()) {
            const dedupKey = event.response?.id || undefined;
            const leftover = assistantTranscriptRef.current;
            assistantTranscriptRef.current = '';
            setLiveAssistantTranscript('');
            commitAssistantTurn(leftover, dedupKey, activeSessionId);
          } else {
            setLiveAssistantTranscript('');
          }

          // If all parallel tools or a queued user turn finished before response.done, trigger follow-up now
          if (needsResponseAfterToolsRef.current || pendingUserResponseRef.current) {
            maybeDispatchPostToolResponse();
            break;
          }

          if (activeToolCountRef.current > 0 || pendingToolCallIdsRef.current.size > 0) {
            break;
          }

          // Recover cleanly if Realtime returned a silent empty completion (zero audio, zero text, zero tools)
          if (
            respStatus === 'completed' &&
            !hadAnyOutput &&
            emptyRetryCountRef.current < 1 &&
            speechStartedAtRef.current === 0 &&
            !isGatingRef.current
          ) {
            emptyRetryCountRef.current += 1;
            updateVoiceStatus('THINKING');
            requestModelResponse();
            break;
          }

          if (isAudioPlayingRef.current) {
            // Safety watchdog so mic cannot stay permanently muted if output_audio_buffer.stopped is lost
            clearTimer(speakingWatchdogTimerRef);
            speakingWatchdogTimerRef.current = window.setTimeout(() => {
              speakingWatchdogTimerRef.current = null;
              if (
                isAudioPlayingRef.current &&
                activeResponseIdRef.current === null &&
                activeToolCountRef.current === 0
              ) {
                isAudioPlayingRef.current = false;
                updateVoiceStatus('LISTENING', true);
              }
            }, SPEAKING_WATCHDOG_MS);
            break;
          }

          // If the user is actively speaking a barge-in interruption, keep LISTENING untouched
          if (speechStartedAtRef.current > 0) {
            break;
          }

          // If this response produced audio but output_audio_buffer.started hasn't arrived yet,
          // wait briefly before reopening the mic so we don't capture the start of Marin's voice.
          if (responseHadAudioRef.current && respStatus !== 'cancelled' && respStatus !== 'failed') {
            clearTimer(audioStartGraceTimerRef);
            audioStartGraceTimerRef.current = window.setTimeout(() => {
              audioStartGraceTimerRef.current = null;
              if (
                !isAudioPlayingRef.current &&
                activeResponseIdRef.current === null &&
                activeToolCountRef.current === 0 &&
                !isGatingRef.current &&
                speechStartedAtRef.current === 0
              ) {
                updateVoiceStatus('LISTENING', true);
              }
            }, AUDIO_START_GRACE_MS);
            break;
          }

          if (!isGatingRef.current) {
            updateVoiceStatus('LISTENING', true);
          }
          break;
        }

        case 'response.function_call_arguments.done': {
          const callId = event.call_id;
          const toolName = event.name;
          const argsStr = event.arguments || '{}';
          if (!callId || !toolName || handledCallIdsRef.current.has(callId)) return;
          handledCallIdsRef.current.add(callId);
          pendingToolCallIdsRef.current.add(callId);

          activeToolCountRef.current += 1;
          needsResponseAfterToolsRef.current = true;
          activeToolNameRef.current = toolName;
          setActiveToolName(toolName);
          pendingToolsRef.current.push(toolName);
          updateVoiceStatus('TOOL_RUNNING');

          let toolOutput = '';
          try {
            const timeoutPromise = new Promise<never>((_, reject) =>
              window.setTimeout(
                () => reject(new Error('Hotel system lookup timed out. Please try again.')),
                TOOL_EXECUTION_TIMEOUT_MS
              )
            );
            const result = await Promise.race([
              KnowledgeApi.executeVoiceTool(toolName, argsStr, activeSessionId),
              timeoutPromise,
            ]);
            if (result.bookingAction && result.bookingAction.type !== 'GENERAL') {
              pendingActionRef.current = result.bookingAction;
              if (
                result.bookingAction.type === 'BOOKING_DETAILS_REQUIRED' &&
                result.bookingAction.data
              ) {
                onBookingDetailsRequestRef.current?.(result.bookingAction.data);
              } else if (
                result.bookingAction.type === 'BOOKING_CONFIRMED' &&
                result.bookingAction.data
              ) {
                onBookingConfirmedRef.current?.(result.bookingAction.data);
              }
            }
            toolOutput = result.output;
          } catch (toolErr: any) {
            toolOutput = JSON.stringify({
              error: toolErr?.message || 'Tool execution failed',
            });
          } finally {
            activeToolCountRef.current = Math.max(0, activeToolCountRef.current - 1);
            pendingToolCallIdsRef.current.delete(callId);
            if (activeToolCountRef.current === 0) {
              activeToolNameRef.current = null;
              setActiveToolName(null);
            }
          }

          sendDataEvent({
            type: 'conversation.item.create',
            item: {
              type: 'function_call_output',
              call_id: callId,
              output: toolOutput,
            },
          });

          // Only dispatch response.create once ALL parallel tool calls & the parent response have completed
          maybeDispatchPostToolResponse();
          break;
        }

        case 'error': {
          const code = event.error?.code || '';
          const msg = event.error?.message || 'Voice session error occurred';

          // Benign race when both OpenAI server barge-in and client response.cancel fire simultaneously
          if (code === 'response_cancel_not_active' || /no active response/i.test(msg)) {
            break;
          }

          console.error('[VoiceConcierge] Server error:', event);
          setVoiceError(msg);
          clearTimer(audioStartGraceTimerRef);
          clearTimer(speakingWatchdogTimerRef);
          activeToolCountRef.current = 0;
          pendingToolCallIdsRef.current.clear();
          needsResponseAfterToolsRef.current = false;
          isAudioPlayingRef.current = false;
          isGatingRef.current = false;
          activeResponseIdRef.current = null;
          activeToolNameRef.current = null;
          setActiveToolName(null);
          setLiveAssistantTranscript('');

          if (pcRef.current && pcRef.current.connectionState === 'connected') {
            updateVoiceStatus('LISTENING', true);
          }
          break;
        }
      }
    },
    [commitAssistantTurn, maybeDispatchPostToolResponse, requestModelResponse, sendDataEvent, updateVoiceStatus]
  );

  const startVoiceCall = useCallback(
    async (recentHistory?: Array<{ role: 'user' | 'assistant'; content: string }>) => {
      if (voiceStatusRef.current !== 'IDLE' && voiceStatusRef.current !== 'ERROR') return;
      isClosingIntentionallyRef.current = false;
      setVoiceError(null);
      updateVoiceStatus('CONNECTING');

      // Create audio playback element & AudioContext synchronously inside user click gesture (Safari/iOS/Chrome)
      setIsAudioPlaybackBlocked(false);
      const audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.muted = false;
      audioEl.volume = 1.0;
      audioEl.setAttribute('playsinline', 'true');
      audioEl.style.display = 'none';
      audioElRef.current = audioEl;
      document.body.appendChild(audioEl);

      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx && !audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
          if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
        }
      } catch {
        // Non-critical
      }

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Microphone access requires a secure HTTPS connection and modern browser.');
        }

        // Acquire microphone and mint OpenAI Realtime ephemeral secret in parallel to cut startup latency
        const [micStream, sessionData] = await Promise.all([
          navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
            },
          }),
          KnowledgeApi.createVoiceSession(propertyIdRef.current, sessionId, {
            turnMode: turnModeRef.current,
            noiseReduction: 'near_field',
            interruptResponse: !noiseGuardRef.current,
          }),
        ]);

        // Keep mic strictly muted during WebRTC handshake so zero ambient sound leaks into OpenAI's buffer
        micStream.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });
        micStreamRef.current = micStream;
        attachMicToAnalyser(micStream);
        activeSessionIdRef.current = sessionData.sessionId;
        propertyNameRef.current = sessionData.propertyName;
        lastSyncedPropertyIdRef.current = propertyIdRef.current;

        const pc = new RTCPeerConnection();
        pcRef.current = pc;

        pc.ontrack = (e) => {
          const remoteStream = e.streams?.[0] || new MediaStream([e.track]);
          if (audioElRef.current) {
            audioElRef.current.srcObject = remoteStream;
            audioElRef.current.muted = false;
            audioElRef.current.volume = 1.0;
            audioElRef.current
              .play()
              .then(() => setIsAudioPlaybackBlocked(false))
              .catch(() => {
                // Surface explicit one-tap speaker unlock button on strict mobile/autoplay browsers
                setIsAudioPlaybackBlocked(true);
              });
          }
        };

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'connected') {
            clearTimer(disconnectGraceTimerRef);
          } else if (pc.connectionState === 'disconnected') {
            clearTimer(disconnectGraceTimerRef);
            disconnectGraceTimerRef.current = window.setTimeout(() => {
              disconnectGraceTimerRef.current = null;
              if (pcRef.current?.connectionState === 'disconnected') {
                cleanupConnection();
                setVoiceError('Voice connection dropped. Click the mic to reconnect.');
                updateVoiceStatus('ERROR');
              }
            }, DISCONNECT_GRACE_MS);
          } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
            const intentional = isClosingIntentionallyRef.current;
            cleanupConnection();
            if (!intentional) {
              setVoiceError('Voice call disconnected unexpectedly.');
              updateVoiceStatus('ERROR');
            } else {
              updateVoiceStatus('IDLE');
            }
          }
        };

        const audioTrack = micStream.getAudioTracks()[0];
        if (audioTrack) {
          pc.addTrack(audioTrack, micStream);
        }

        const dc = pc.createDataChannel('oai-events');
        dcRef.current = dc;

        dc.onopen = () => {
          // Seed brief recent text context without forcing Marin to speak first
          recentTurnsRef.current = (recentHistory || [])
            .filter((t) => (t.content || '').trim().length > 0)
            .slice(-6);

          if (recentTurnsRef.current.length > 0) {
            for (const turn of recentTurnsRef.current.slice(-4)) {
              const trimmedContent = turn.content.trim();
              sendDataEvent({
                type: 'conversation.item.create',
                item: {
                  type: 'message',
                  role: turn.role,
                  content: [
                    {
                      type: turn.role === 'user' ? 'input_text' : 'output_text',
                      text: trimmedContent,
                    },
                  ],
                },
              });
            }
          }

          // Start cleanly in LISTENING mode — Marin waits for the guest to speak first
          sendDataEvent({ type: 'input_audio_buffer.clear' });
          updateVoiceStatus('LISTENING');
        };

        dc.onmessage = (e) => {
          try {
            const parsed = JSON.parse(e.data);
            handleServerEvent(parsed, sessionData.sessionId);
          } catch {
            // ignore non-JSON frames
          }
        };

        dc.onerror = () => {
          setVoiceError('Voice data channel disconnected.');
        };

        dc.onclose = () => {
          if (!isClosingIntentionallyRef.current && voiceStatusRef.current !== 'IDLE') {
            cleanupConnection();
            setVoiceError('Voice session ended. Tap the mic to start a new call.');
            updateVoiceStatus('ERROR');
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const sdpRes = await fetch('https://api.openai.com/v1/realtime/calls', {
          method: 'POST',
          body: offer.sdp,
          headers: {
            Authorization: `Bearer ${sessionData.ephemeralKey}`,
            'Content-Type': 'application/sdp',
          },
        });

        if (!sdpRes.ok) {
          const errText = await sdpRes.text();
          throw new Error(`OpenAI Realtime WebRTC handshake failed (${sdpRes.status}): ${errText}`);
        }

        const answerSdp = await sdpRes.text();
        await pc.setRemoteDescription({
          type: 'answer',
          sdp: answerSdp,
        });
      } catch (err: any) {
        cleanupConnection();
        const message =
          err?.name === 'NotAllowedError'
            ? 'Microphone permission was denied. Please allow mic access in your browser to talk with Marin.'
            : err?.response?.data?.message || err?.message || 'Unable to start voice session.';
        setVoiceError(message);
        updateVoiceStatus('ERROR');
      }
    },
    [attachMicToAnalyser, cleanupConnection, handleServerEvent, sendDataEvent, sessionId, updateVoiceStatus]
  );

  const unlockAudioPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.muted = false;
      audioElRef.current.volume = 1.0;
      audioElRef.current
        .play()
        .then(() => setIsAudioPlaybackBlocked(false))
        .catch(() => {});
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, []);

  /**
   * Synchronizes typed text chat turns or interactive booking popup events into the active WebRTC voice session.
   * When triggerReply is true, asks Marin to immediately acknowledge aloud (e.g., after Booking Confirmation popup).
   */
  const syncExternalTurn = useCallback(
    (role: 'user' | 'assistant', content: string, triggerReply = false) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      recentTurnsRef.current = [...recentTurnsRef.current.slice(-5), { role, content: trimmed }];
      if (dcRef.current?.readyState === 'open') {
        sendDataEvent({
          type: 'conversation.item.create',
          item: {
            type: 'message',
            role,
            content: [
              {
                type: role === 'user' ? 'input_text' : 'output_text',
                text: trimmed,
              },
            ],
          },
        });
        if (triggerReply) {
          if (activeResponseIdRef.current !== null) {
            sendDataEvent({ type: 'response.cancel' });
            sendDataEvent({ type: 'output_audio_buffer.clear' });
            activeResponseIdRef.current = null;
            isAudioPlayingRef.current = false;
          }
          updateVoiceStatus('THINKING');
          requestModelResponse();
        }
      }
    },
    [requestModelResponse, sendDataEvent, updateVoiceStatus]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    if (nextMuted) {
      sendDataEvent({ type: 'input_audio_buffer.clear' });
    }
    syncMicTrackEnabled();
  }, [sendDataEvent, syncMicTrackEnabled]);

  const setNoiseGuard = useCallback(
    (enabled: boolean) => {
      noiseGuardRef.current = enabled;
      setNoiseGuardState(enabled);

      if (dcRef.current?.readyState === 'open' && turnModeRef.current === 'HANDS_FREE') {
        sendDataEvent({
          type: 'session.update',
          session: {
            type: 'realtime',
            audio: {
              input: {
                turn_detection: {
                  type: 'semantic_vad',
                  eagerness: 'medium',
                  create_response: false,
                  interrupt_response: !enabled,
                },
              },
            },
          },
        });
      }

      syncMicTrackEnabled();
    },
    [sendDataEvent, syncMicTrackEnabled]
  );

  const setTurnMode = useCallback(
    (nextMode: VoiceTurnMode) => {
      clearTimer(pttTailTimerRef);
      turnModeRef.current = nextMode;
      setTurnModeState(nextMode);
      isPushToTalkActiveRef.current = false;
      setIsPushToTalkActive(false);

      if (dcRef.current?.readyState === 'open') {
        sendDataEvent({ type: 'input_audio_buffer.clear' });
        sendDataEvent({
          type: 'session.update',
          session: {
            type: 'realtime',
            audio: {
              input: {
                turn_detection:
                  nextMode === 'PUSH_TO_TALK'
                    ? null
                    : {
                        type: 'semantic_vad',
                        eagerness: 'medium',
                        create_response: false,
                        interrupt_response: !noiseGuardRef.current,
                      },
              },
            },
          },
        });
      }
      syncMicTrackEnabled();
    },
    [sendDataEvent, syncMicTrackEnabled]
  );

  const interruptAssistant = useCallback(() => {
    gateSeqRef.current += 1;
    isGatingRef.current = false;
    clearTimer(audioStartGraceTimerRef);
    clearTimer(speakingWatchdogTimerRef);
    sendDataEvent({ type: 'response.cancel' });
    sendDataEvent({ type: 'output_audio_buffer.clear' });
    sendDataEvent({ type: 'input_audio_buffer.clear' });
    isAudioPlayingRef.current = false;
    responseHadAudioRef.current = false;
    activeResponseIdRef.current = null;
    assistantTranscriptRef.current = '';
    setLiveAssistantTranscript('');
    updateVoiceStatus('LISTENING', true);
  }, [sendDataEvent, updateVoiceStatus]);

  const startPushToTalk = useCallback(() => {
    if (turnModeRef.current !== 'PUSH_TO_TALK' || !micStreamRef.current) return;
    clearTimer(pttTailTimerRef);
    clearTimer(audioStartGraceTimerRef);
    clearTimer(speakingWatchdogTimerRef);
    gateSeqRef.current += 1;
    isGatingRef.current = false;

    if (isAudioPlayingRef.current || activeResponseIdRef.current !== null || voiceStatusRef.current === 'SPEAKING') {
      sendDataEvent({ type: 'response.cancel' });
      sendDataEvent({ type: 'output_audio_buffer.clear' });
      isAudioPlayingRef.current = false;
      responseHadAudioRef.current = false;
      activeResponseIdRef.current = null;
    }

    sendDataEvent({ type: 'input_audio_buffer.clear' });
    isPushToTalkActiveRef.current = true;
    setIsPushToTalkActive(true);
    speechStartedAtRef.current = Date.now();
    updateVoiceStatus('LISTENING');
  }, [sendDataEvent, updateVoiceStatus]);

  const stopPushToTalk = useCallback(() => {
    if (!isPushToTalkActiveRef.current) return;
    isPushToTalkActiveRef.current = false;
    setIsPushToTalkActive(false);

    const heldMs = speechStartedAtRef.current ? Date.now() - speechStartedAtRef.current : 0;
    if (heldMs < 150) {
      speechStartedAtRef.current = 0;
      syncMicTrackEnabled();
      sendDataEvent({ type: 'input_audio_buffer.clear' });
      return;
    }

    // Keep mic open for a brief 260ms tail so WebRTC finishes transmitting the final syllable before commit
    clearTimer(pttTailTimerRef);
    voiceStatusRef.current = 'THINKING';
    setVoiceStatus('THINKING');

    pttTailTimerRef.current = window.setTimeout(() => {
      pttTailTimerRef.current = null;
      setMicTracksEnabled(false);
      // Commit buffer; conversation.item.input_audio_transcription.completed will gate & trigger response.create
      sendDataEvent({ type: 'input_audio_buffer.commit' });
      // Recover cleanly to LISTENING if PTT clip was silent/empty and server emits no completion event
      clearTimer(transcriptionWaitTimerRef);
      transcriptionWaitTimerRef.current = window.setTimeout(() => {
        transcriptionWaitTimerRef.current = null;
        if (
          voiceStatusRef.current === 'THINKING' &&
          !isGatingRef.current &&
          !isAudioPlayingRef.current &&
          activeResponseIdRef.current === null &&
          activeToolCountRef.current === 0
        ) {
          updateVoiceStatus('LISTENING');
        }
      }, TRANSCRIPTION_WAIT_TIMEOUT_MS);
    }, PTT_TAIL_DELAY_MS);
  }, [sendDataEvent, setMicTracksEnabled, syncMicTrackEnabled, updateVoiceStatus]);

  const endVoiceCall = useCallback(() => {
    isClosingIntentionallyRef.current = true;
    cleanupConnection();
    setVoiceError(null);
    updateVoiceStatus('IDLE');
  }, [cleanupConnection, updateVoiceStatus]);

  return {
    voiceStatus,
    isVoiceActive:
      voiceStatus === 'CONNECTING' ||
      voiceStatus === 'LISTENING' ||
      voiceStatus === 'THINKING' ||
      voiceStatus === 'SPEAKING' ||
      voiceStatus === 'TOOL_RUNNING',
    isMuted,
    turnMode,
    noiseGuard,
    isPushToTalkActive,
    activeToolName,
    liveUserTranscript,
    liveAssistantTranscript,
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
  };
}
