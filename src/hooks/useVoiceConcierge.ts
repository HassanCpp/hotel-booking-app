import { useState, useRef, useCallback, useEffect } from 'react';
import { KnowledgeApi } from '../api/knowledge';

export type VoiceStatus =
  | 'IDLE'
  | 'CONNECTING'
  | 'LISTENING'
  | 'SPEAKING'
  | 'TOOL_RUNNING'
  | 'ERROR';

export type VoiceTurnMode = 'HANDS_FREE' | 'PUSH_TO_TALK';

export interface VoiceBookingAction {
  type: 'ROOMS_AVAILABLE' | 'QUOTE_GENERATED' | 'BOOKING_CONFIRMED' | 'BOOKING_CANCELLED' | 'GENERAL';
  data?: any;
}

interface UseVoiceConciergeOptions {
  sessionId: string;
  propertyId?: string;
  onTranscriptCommit: (turn: {
    role: 'user' | 'assistant';
    content: string;
    toolCallsMade?: string[];
    bookingAction?: VoiceBookingAction;
  }) => void;
}

const TOOL_EXECUTION_TIMEOUT_MS = 25000;
const GATE_TIMEOUT_MS = 3000;
const MIC_REOPEN_DELAY_MS = 180;
const HESITATION_FILLERS = new Set([
  'mhm',
  'mm',
  'hmm',
  'hm',
  'uh',
  'um',
  'erm',
  'ah',
  'eh',
  'uh-huh',
  'uhuh',
  'uh huh',
]);

/**
 * Filters empty transcriptions, stray single letters, hesitation noises, and ASR tags.
 */
function isValidSpokenTranscript(rawTranscript: string, durationMs: number, mode: VoiceTurnMode): boolean {
  const cleaned = rawTranscript.trim();
  if (!cleaned) return false;

  // Reject pure punctuation / musical notes / symbols
  if (/^[\s\p{P}\p{S}]+$/u.test(cleaned)) return false;

  // Reject pure bracketed or parenthesized non-speech tags like [Music], [Silence], (sigh)
  if (/^(\[[^\]]+\]|\([^)]+\)|<[^>]+>)+$/i.test(cleaned)) return false;

  // Reject stray single-character artifacts (e.g., "S", "A", "I")
  const alnumOnly = cleaned.replace(/[^\p{L}\p{N}]/gu, '');
  if (alnumOnly.length <= 1) return false;

  // Reject standalone ambient hesitation fillers like "Mhm.", "Hmm", "Uh" in hands-free mode
  const normalizedLower = cleaned
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (mode === 'HANDS_FREE' && HESITATION_FILLERS.has(normalizedLower)) {
    return false;
  }

  // In hands-free mode, ignore ultra-brief sub-220ms transient clicks/dings with <=2 chars
  if (mode === 'HANDS_FREE' && durationMs > 0 && durationMs < 220 && alnumOnly.length <= 2) {
    return false;
  }

  return true;
}

export function useVoiceConcierge({
  sessionId,
  propertyId,
  onTranscriptCommit,
}: UseVoiceConciergeOptions) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('IDLE');
  const [isMuted, setIsMuted] = useState(false);
  const [turnMode, setTurnModeState] = useState<VoiceTurnMode>('HANDS_FREE');
  const [noiseGuard, setNoiseGuardState] = useState(true);
  const [isPushToTalkActive, setIsPushToTalkActive] = useState(false);
  const [activeToolName, setActiveToolName] = useState<string | null>(null);
  const [liveUserTranscript, setLiveUserTranscript] = useState('');
  const [liveAssistantTranscript, setLiveAssistantTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Authoritative refs to prevent stale closures inside WebRTC callbacks
  const voiceStatusRef = useRef<VoiceStatus>('IDLE');
  const isMutedRef = useRef<boolean>(false);
  const turnModeRef = useRef<VoiceTurnMode>('HANDS_FREE');
  const noiseGuardRef = useRef<boolean>(true);
  const isPushToTalkActiveRef = useRef<boolean>(false);
  const isToolRunningRef = useRef<boolean>(false);
  const isAudioPlayingRef = useRef<boolean>(false);
  const activeResponseIdRef = useRef<string | null>(null);
  const activeToolNameRef = useRef<string | null>(null);
  const speechStartedAtRef = useRef<number>(0);
  const micReopenTimerRef = useRef<number | null>(null);
  const gateSeqRef = useRef<number>(0);
  const recentTurnsRef = useRef<Array<{ role: 'user' | 'assistant'; content: string }>>([]);

  // Per-turn transcript & tool tracking
  const pendingToolsRef = useRef<string[]>([]);
  const pendingActionRef = useRef<VoiceBookingAction | undefined>(undefined);
  const assistantTranscriptRef = useRef<string>('');
  const activeTranscriptChannelRef = useRef<'output_audio' | 'audio' | null>(null);
  const handledCallIdsRef = useRef<Set<string>>(new Set());
  const seenUserItemIdsRef = useRef<Set<string>>(new Set());
  const seenAssistantItemIdsRef = useRef<Set<string>>(new Set());

  const onTranscriptCommitRef = useRef(onTranscriptCommit);
  onTranscriptCommitRef.current = onTranscriptCommit;

  const clearMicReopenTimer = useCallback(() => {
    if (micReopenTimerRef.current !== null) {
      window.clearTimeout(micReopenTimerRef.current);
      micReopenTimerRef.current = null;
    }
  }, []);

  const syncMicTrackEnabled = useCallback(
    (delayReopen = false) => {
      const stream = micStreamRef.current;
      if (!stream) return;

      const blockedBySpeechOrTool =
        turnModeRef.current === 'HANDS_FREE' &&
        noiseGuardRef.current &&
        (isAudioPlayingRef.current ||
          isToolRunningRef.current ||
          voiceStatusRef.current === 'SPEAKING' ||
          voiceStatusRef.current === 'TOOL_RUNNING');

      const shouldEnable =
        !isMutedRef.current &&
        (turnModeRef.current === 'PUSH_TO_TALK'
          ? isPushToTalkActiveRef.current
          : !blockedBySpeechOrTool);

      clearMicReopenTimer();

      if (!shouldEnable) {
        stream.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });
        return;
      }

      if (delayReopen && turnModeRef.current === 'HANDS_FREE') {
        micReopenTimerRef.current = window.setTimeout(() => {
          micStreamRef.current?.getAudioTracks().forEach((track) => {
            track.enabled = !isMutedRef.current;
          });
          micReopenTimerRef.current = null;
        }, MIC_REOPEN_DELAY_MS);
        return;
      }

      stream.getAudioTracks().forEach((track) => {
        track.enabled = true;
      });
    },
    [clearMicReopenTimer]
  );

  const updateVoiceStatus = useCallback(
    (nextStatus: VoiceStatus, delayMicReopen = false) => {
      voiceStatusRef.current = nextStatus;
      setVoiceStatus(nextStatus);
      syncMicTrackEnabled(delayMicReopen);
    },
    [syncMicTrackEnabled]
  );

  const cleanupConnection = useCallback(() => {
    clearMicReopenTimer();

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
    isToolRunningRef.current = false;
    isAudioPlayingRef.current = false;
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

    setIsPushToTalkActive(false);
    setLiveUserTranscript('');
    setLiveAssistantTranscript('');
    setActiveToolName(null);
    isMutedRef.current = false;
    setIsMuted(false);
  }, [clearMicReopenTimer]);

  useEffect(() => {
    return () => {
      cleanupConnection();
    };
  }, [cleanupConnection]);

  const sendDataEvent = useCallback((payload: Record<string, any>): boolean => {
    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const commitAssistantTurn = useCallback(
    (rawText: string, dedupKey: string | undefined, activeSessionId: string, activePropertyId?: string) => {
      const finalText = rawText.trim();
      if (!finalText) return;
      if (dedupKey && seenAssistantItemIdsRef.current.has(dedupKey)) return;
      if (dedupKey) seenAssistantItemIdsRef.current.add(dedupKey);

      const toolsMade = [...pendingToolsRef.current];
      const action = pendingActionRef.current;
      pendingToolsRef.current = [];
      pendingActionRef.current = undefined;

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
        propertyId: activePropertyId,
      }).catch(() => {});
    },
    []
  );

  const handleServerEvent = useCallback(
    async (event: any, activeSessionId: string, activePropertyId?: string) => {
      if (!event || !event.type) return;

      switch (event.type) {
        case 'input_audio_buffer.speech_started':
          gateSeqRef.current += 1;
          speechStartedAtRef.current = Date.now();
          if (!isToolRunningRef.current && !isAudioPlayingRef.current) {
            updateVoiceStatus('LISTENING');
          }
          setLiveUserTranscript('');
          break;

        case 'conversation.item.input_audio_transcription.delta':
          if (typeof event.delta === 'string') {
            setLiveUserTranscript((prev) => prev + event.delta);
          }
          break;

        case 'conversation.item.input_audio_transcription.failed':
          speechStartedAtRef.current = 0;
          setLiveUserTranscript('');
          if (!isToolRunningRef.current && !isAudioPlayingRef.current) {
            updateVoiceStatus('LISTENING', true);
          }
          break;

        case 'conversation.item.input_audio_transcription.completed': {
          const itemId = event.item_id as string | undefined;
          const rawText = event.transcript || '';
          const durationMs = speechStartedAtRef.current ? Date.now() - speechStartedAtRef.current : 0;
          speechStartedAtRef.current = 0;
          setLiveUserTranscript('');

          if (itemId && seenUserItemIdsRef.current.has(itemId)) break;
          if (!isValidSpokenTranscript(rawText, durationMs, turnModeRef.current)) {
            break;
          }
          if (itemId) seenUserItemIdsRef.current.add(itemId);

          const text = rawText.trim();
          const historyForGate = recentTurnsRef.current.slice(-6);
          recentTurnsRef.current = [...historyForGate.slice(-5), { role: 'user', content: text }];

          onTranscriptCommitRef.current({ role: 'user', content: text });
          KnowledgeApi.logVoiceTurn({
            sessionId: activeSessionId,
            role: 'user',
            content: text,
            propertyId: activePropertyId,
          }).catch(() => {});

          // Enforce code-level domain guardrail before triggering Realtime response.create
          const myGateSeq = ++gateSeqRef.current;
          let verdict: { allowed: boolean; route: string; refusalText?: string } = {
            allowed: true,
            route: 'PROPERTY_INQUIRY',
          };

          try {
            const gatePromise = KnowledgeApi.gateVoiceTurn({
              transcript: text,
              history: historyForGate,
              propertyId: activePropertyId,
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
          }

          if (myGateSeq !== gateSeqRef.current || dcRef.current?.readyState !== 'open') {
            break;
          }

          if (!verdict.allowed) {
            const safeRefusal = (
              verdict.refusalText ||
              'I apologize, I am strictly your Hotel Marketplace Concierge and can only assist with hotels, property policies, and bookings.'
            ).replace(/"/g, "'");
            sendDataEvent({
              type: 'response.create',
              response: {
                tool_choice: 'none',
                instructions: `Speak ONLY this exact polite refusal sentence word-for-word and stop immediately: "${safeRefusal}"`,
              },
            });
          } else {
            sendDataEvent({ type: 'response.create' });
          }
          break;
        }

        case 'response.created':
          activeResponseIdRef.current = event.response?.id || 'active';
          assistantTranscriptRef.current = '';
          activeTranscriptChannelRef.current = null;
          setLiveAssistantTranscript('');
          setVoiceError(null);
          break;

        case 'output_audio_buffer.started':
          isAudioPlayingRef.current = true;
          updateVoiceStatus('SPEAKING');
          break;

        case 'output_audio_buffer.stopped':
        case 'output_audio_buffer.cleared':
          isAudioPlayingRef.current = false;
          if (!isToolRunningRef.current && !activeResponseIdRef.current) {
            updateVoiceStatus('LISTENING', true);
          }
          break;

        case 'response.output_audio_transcript.delta':
        case 'response.audio_transcript.delta': {
          const channel =
            event.type === 'response.output_audio_transcript.delta' ? 'output_audio' : 'audio';
          if (
            activeTranscriptChannelRef.current &&
            activeTranscriptChannelRef.current !== channel
          ) {
            break;
          }
          activeTranscriptChannelRef.current = channel;
          if (typeof event.delta === 'string') {
            if (!isToolRunningRef.current) {
              updateVoiceStatus('SPEAKING');
            }
            assistantTranscriptRef.current += event.delta;
            setLiveAssistantTranscript(assistantTranscriptRef.current);
          }
          break;
        }

        case 'response.output_audio_transcript.done':
        case 'response.audio_transcript.done': {
          const channel =
            event.type === 'response.output_audio_transcript.done' ? 'output_audio' : 'audio';
          if (
            activeTranscriptChannelRef.current &&
            activeTranscriptChannelRef.current !== channel
          ) {
            break;
          }
          const finalText = event.transcript || assistantTranscriptRef.current || '';
          const dedupKey = event.item_id || event.response_id || activeResponseIdRef.current || undefined;
          assistantTranscriptRef.current = '';
          setLiveAssistantTranscript('');
          commitAssistantTurn(finalText, dedupKey, activeSessionId, activePropertyId);
          break;
        }

        case 'response.done': {
          activeResponseIdRef.current = null;
          const respStatus = event.response?.status;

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
            commitAssistantTurn(leftover, dedupKey, activeSessionId, activePropertyId);
          } else {
            setLiveAssistantTranscript('');
          }

          if (!isToolRunningRef.current && !isAudioPlayingRef.current) {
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

          isToolRunningRef.current = true;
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
            }
            toolOutput = result.output;
          } catch (toolErr: any) {
            toolOutput = JSON.stringify({
              error: toolErr?.message || 'Tool execution failed',
            });
          } finally {
            isToolRunningRef.current = false;
            activeToolNameRef.current = null;
            setActiveToolName(null);
          }

          const sentOutput = sendDataEvent({
            type: 'conversation.item.create',
            item: {
              type: 'function_call_output',
              call_id: callId,
              output: toolOutput,
            },
          });
          const sentCreate = sentOutput && sendDataEvent({ type: 'response.create' });

          if (!sentCreate) {
            updateVoiceStatus('LISTENING', true);
          }
          break;
        }

        case 'error': {
          const msg = event.error?.message || 'Voice session error occurred';
          console.error('[VoiceConcierge] Server error:', event);
          setVoiceError(msg);
          isToolRunningRef.current = false;
          isAudioPlayingRef.current = false;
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
    [commitAssistantTurn, sendDataEvent, updateVoiceStatus]
  );

  const startVoiceCall = useCallback(
    async (recentHistory?: Array<{ role: 'user' | 'assistant'; content: string }>) => {
      if (voiceStatusRef.current !== 'IDLE' && voiceStatusRef.current !== 'ERROR') return;
      setVoiceError(null);
      updateVoiceStatus('CONNECTING');

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Microphone access requires a secure HTTPS connection and modern browser.');
        }

        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        });
        micStreamRef.current = micStream;

        const sessionData = await KnowledgeApi.createVoiceSession(propertyId, sessionId);

        const pc = new RTCPeerConnection();
        pcRef.current = pc;

        const audioEl = document.createElement('audio');
        audioEl.autoplay = true;
        audioEl.setAttribute('playsinline', 'true');
        audioElRef.current = audioEl;
        document.body.appendChild(audioEl);

        pc.ontrack = (e) => {
          audioEl.srcObject = e.streams[0];
        };

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
            cleanupConnection();
            updateVoiceStatus('IDLE');
          }
        };

        const audioTrack = micStream.getAudioTracks()[0];
        if (audioTrack) {
          pc.addTrack(audioTrack, micStream);
        }

        const dc = pc.createDataChannel('oai-events');
        dcRef.current = dc;

        dc.onopen = () => {
          updateVoiceStatus('LISTENING');

          // Apply current turn mode if guest switched to Push-to-Talk before or during connect
          if (turnModeRef.current === 'PUSH_TO_TALK') {
            sendDataEvent({
              type: 'session.update',
              session: {
                type: 'realtime',
                audio: {
                  input: {
                    turn_detection: null,
                  },
                },
              },
            });
          }

          // Seed brief recent text context using valid Realtime content types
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

          // Greet the guest briefly when voice mode connects
          sendDataEvent({
            type: 'response.create',
            response: {
              instructions:
                'Briefly welcome the guest by voice as Marin, the luxury Hotel AI concierge, and ask how you can help them explore stays or make a reservation today.',
            },
          });
        };

        dc.onmessage = (e) => {
          try {
            const parsed = JSON.parse(e.data);
            handleServerEvent(parsed, sessionData.sessionId, propertyId);
          } catch {
            // ignore non-JSON frames
          }
        };

        dc.onerror = () => {
          setVoiceError('Voice data channel disconnected.');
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
    [cleanupConnection, handleServerEvent, propertyId, sendDataEvent, sessionId, updateVoiceStatus]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    syncMicTrackEnabled();
  }, [syncMicTrackEnabled]);

  const setNoiseGuard = useCallback(
    (enabled: boolean) => {
      noiseGuardRef.current = enabled;
      setNoiseGuardState(enabled);
      syncMicTrackEnabled();
    },
    [syncMicTrackEnabled]
  );

  const setTurnMode = useCallback(
    (nextMode: VoiceTurnMode) => {
      turnModeRef.current = nextMode;
      setTurnModeState(nextMode);
      isPushToTalkActiveRef.current = false;
      setIsPushToTalkActive(false);

      if (dcRef.current?.readyState === 'open') {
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
                        eagerness: 'low',
                        create_response: false,
                        interrupt_response: false,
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
    sendDataEvent({ type: 'response.cancel' });
    sendDataEvent({ type: 'output_audio_buffer.clear' });
    isAudioPlayingRef.current = false;
    activeResponseIdRef.current = null;
    updateVoiceStatus('LISTENING');
  }, [sendDataEvent, updateVoiceStatus]);

  const startPushToTalk = useCallback(() => {
    if (turnModeRef.current !== 'PUSH_TO_TALK' || !micStreamRef.current) return;
    if (isAudioPlayingRef.current || voiceStatusRef.current === 'SPEAKING') {
      sendDataEvent({ type: 'response.cancel' });
      sendDataEvent({ type: 'output_audio_buffer.clear' });
      isAudioPlayingRef.current = false;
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
    syncMicTrackEnabled();

    const heldMs = speechStartedAtRef.current ? Date.now() - speechStartedAtRef.current : 0;
    if (heldMs < 150) {
      speechStartedAtRef.current = 0;
      sendDataEvent({ type: 'input_audio_buffer.clear' });
      return;
    }

    // Commit buffer; conversation.item.input_audio_transcription.completed will gate & trigger response.create
    sendDataEvent({ type: 'input_audio_buffer.commit' });
  }, [sendDataEvent, syncMicTrackEnabled]);

  const endVoiceCall = useCallback(() => {
    cleanupConnection();
    setVoiceError(null);
    updateVoiceStatus('IDLE');
  }, [cleanupConnection, updateVoiceStatus]);

  return {
    voiceStatus,
    isVoiceActive:
      voiceStatus === 'CONNECTING' ||
      voiceStatus === 'LISTENING' ||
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
    startVoiceCall,
    toggleMute,
    setTurnMode,
    setNoiseGuard,
    startPushToTalk,
    stopPushToTalk,
    interruptAssistant,
    endVoiceCall,
  };
}
