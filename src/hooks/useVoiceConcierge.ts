import { useState, useRef, useCallback, useEffect } from 'react';
import { KnowledgeApi } from '../api/knowledge';

export type VoiceStatus =
  | 'IDLE'
  | 'CONNECTING'
  | 'LISTENING'
  | 'SPEAKING'
  | 'TOOL_RUNNING'
  | 'ERROR';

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

export function useVoiceConcierge({
  sessionId,
  propertyId,
  onTranscriptCommit,
}: UseVoiceConciergeOptions) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('IDLE');
  const [isMuted, setIsMuted] = useState(false);
  const [activeToolName, setActiveToolName] = useState<string | null>(null);
  const [liveUserTranscript, setLiveUserTranscript] = useState('');
  const [liveAssistantTranscript, setLiveAssistantTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Track tool calls and actions executed during the current assistant response turn
  const pendingToolsRef = useRef<string[]>([]);
  const pendingActionRef = useRef<VoiceBookingAction | undefined>(undefined);
  const assistantTranscriptRef = useRef<string>('');
  const handledCallIdsRef = useRef<Set<string>>(new Set());

  const onTranscriptCommitRef = useRef(onTranscriptCommit);
  onTranscriptCommitRef.current = onTranscriptCommit;

  const cleanupConnection = useCallback(() => {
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

    pendingToolsRef.current = [];
    pendingActionRef.current = undefined;
    assistantTranscriptRef.current = '';
    handledCallIdsRef.current.clear();
    setLiveUserTranscript('');
    setLiveAssistantTranscript('');
    setActiveToolName(null);
    setIsMuted(false);
  }, []);

  useEffect(() => {
    return () => {
      cleanupConnection();
    };
  }, [cleanupConnection]);

  const sendDataEvent = useCallback((payload: Record<string, any>) => {
    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify(payload));
    }
  }, []);

  const handleServerEvent = useCallback(
    async (event: any, activeSessionId: string, activePropertyId?: string) => {
      if (!event || !event.type) return;

      switch (event.type) {
        case 'input_audio_buffer.speech_started':
          setVoiceStatus('LISTENING');
          setLiveUserTranscript('');
          break;

        case 'conversation.item.input_audio_transcription.delta':
          if (typeof event.delta === 'string') {
            setLiveUserTranscript((prev) => prev + event.delta);
          }
          break;

        case 'conversation.item.input_audio_transcription.completed': {
          const text = (event.transcript || '').trim();
          setLiveUserTranscript('');
          if (text) {
            onTranscriptCommitRef.current({ role: 'user', content: text });
            KnowledgeApi.logVoiceTurn({
              sessionId: activeSessionId,
              role: 'user',
              content: text,
              propertyId: activePropertyId,
            }).catch(() => {});
          }
          break;
        }

        case 'response.created':
          assistantTranscriptRef.current = '';
          setLiveAssistantTranscript('');
          break;

        case 'response.output_audio_transcript.delta':
        case 'response.audio_transcript.delta':
          if (typeof event.delta === 'string') {
            setVoiceStatus('SPEAKING');
            assistantTranscriptRef.current += event.delta;
            setLiveAssistantTranscript(assistantTranscriptRef.current);
          }
          break;

        case 'response.output_audio_transcript.done':
        case 'response.audio_transcript.done': {
          const finalText = (event.transcript || assistantTranscriptRef.current || '').trim();
          assistantTranscriptRef.current = '';
          setLiveAssistantTranscript('');
          if (finalText) {
            const toolsMade = [...pendingToolsRef.current];
            const action = pendingActionRef.current;
            pendingToolsRef.current = [];
            pendingActionRef.current = undefined;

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
          }
          break;
        }

        case 'response.done':
          if (!activeToolName) {
            setVoiceStatus((prev) => (prev === 'TOOL_RUNNING' ? prev : 'LISTENING'));
          }
          break;

        case 'response.function_call_arguments.done': {
          const callId = event.call_id;
          const toolName = event.name;
          const argsStr = event.arguments || '{}';
          if (!callId || !toolName || handledCallIdsRef.current.has(callId)) return;
          handledCallIdsRef.current.add(callId);

          setVoiceStatus('TOOL_RUNNING');
          setActiveToolName(toolName);
          pendingToolsRef.current.push(toolName);

          try {
            const result = await KnowledgeApi.executeVoiceTool(toolName, argsStr, activeSessionId);
            if (result.bookingAction && result.bookingAction.type !== 'GENERAL') {
              pendingActionRef.current = result.bookingAction;
            }

            // Return tool output to Realtime session and ask Marin to speak the answer
            sendDataEvent({
              type: 'conversation.item.create',
              item: {
                type: 'function_call_output',
                call_id: callId,
                output: result.output,
              },
            });
            sendDataEvent({ type: 'response.create' });
          } catch (toolErr: any) {
            sendDataEvent({
              type: 'conversation.item.create',
              item: {
                type: 'function_call_output',
                call_id: callId,
                output: JSON.stringify({
                  error: toolErr?.message || 'Tool execution failed',
                }),
              },
            });
            sendDataEvent({ type: 'response.create' });
          } finally {
            setActiveToolName(null);
            setVoiceStatus('SPEAKING');
          }
          break;
        }

        case 'error': {
          const msg = event.error?.message || 'Voice session error occurred';
          console.error('[VoiceConcierge] Server error:', event);
          setVoiceError(msg);
          break;
        }
      }
    },
    [activeToolName, sendDataEvent]
  );

  const startVoiceCall = useCallback(
    async (recentHistory?: Array<{ role: 'user' | 'assistant'; content: string }>) => {
      if (voiceStatus !== 'IDLE' && voiceStatus !== 'ERROR') return;
      setVoiceError(null);
      setVoiceStatus('CONNECTING');

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Microphone access requires a secure HTTPS connection and modern browser.');
        }

        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micStreamRef.current = micStream;

        const sessionData = await KnowledgeApi.createVoiceSession(propertyId, sessionId);

        const pc = new RTCPeerConnection();
        pcRef.current = pc;

        // Remote audio output element for Marin's voice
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
            setVoiceStatus('IDLE');
          }
        };

        // Attach local microphone audio track
        const audioTrack = micStream.getAudioTracks()[0];
        if (audioTrack) {
          pc.addTrack(audioTrack, micStream);
        }

        // Open Realtime events DataChannel
        const dc = pc.createDataChannel('oai-events');
        dcRef.current = dc;

        dc.onopen = () => {
          setVoiceStatus('LISTENING');

          // Seed brief recent text context into Realtime session so conversation flows seamlessly
          if (recentHistory && recentHistory.length > 0) {
            for (const turn of recentHistory.slice(-4)) {
              sendDataEvent({
                type: 'conversation.item.create',
                item: {
                  type: 'message',
                  role: turn.role,
                  content: [
                    {
                      type: turn.role === 'user' ? 'input_text' : 'text',
                      text: turn.content,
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

        // Negotiate WebRTC SDP directly with OpenAI Realtime API using Ephemeral Key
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
        setVoiceStatus('ERROR');
      }
    },
    [cleanupConnection, handleServerEvent, propertyId, sendDataEvent, sessionId, voiceStatus]
  );

  const toggleMute = useCallback(() => {
    const stream = micStreamRef.current;
    if (!stream) return;
    const nextMuted = !isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsMuted(nextMuted);
  }, [isMuted]);

  const endVoiceCall = useCallback(() => {
    cleanupConnection();
    setVoiceError(null);
    setVoiceStatus('IDLE');
  }, [cleanupConnection]);

  return {
    voiceStatus,
    isVoiceActive:
      voiceStatus === 'CONNECTING' ||
      voiceStatus === 'LISTENING' ||
      voiceStatus === 'SPEAKING' ||
      voiceStatus === 'TOOL_RUNNING',
    isMuted,
    activeToolName,
    liveUserTranscript,
    liveAssistantTranscript,
    voiceError,
    startVoiceCall,
    toggleMute,
    endVoiceCall,
  };
}
