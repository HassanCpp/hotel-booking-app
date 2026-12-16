export type VoiceTurnMode = 'HANDS_FREE' | 'PUSH_TO_TALK';

export const ECHO_GUARD_WINDOW_MS = 2500;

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

// Known Whisper / gpt-4o-mini-transcribe phantom hallucinations emitted on silence or brief noise
const PHANTOM_HALLUCINATION_PHRASES = new Set([
  'thanks for watching',
  'thank you for watching',
  'please subscribe',
  'subscribe',
  'like and subscribe',
  'subtitles by',
  'captions by',
  'amara org',
  'you',
]);

export function normalizeTextForComparison(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Filters empty transcriptions, stray single letters, hesitation noises,
 * ASR tags, known silence hallucinations, and immediate speaker echo.
 */
export function isValidSpokenTranscript(
  rawTranscript: string,
  durationMs: number,
  mode: VoiceTurnMode,
  lastAssistantSpeech?: { text: string; endedAt: number }
): boolean {
  const cleaned = rawTranscript.trim();
  if (!cleaned) return false;

  // Reject pure punctuation / musical notes / symbols
  if (/^[\s\p{P}\p{S}]+$/u.test(cleaned)) return false;

  // Reject pure bracketed or parenthesized non-speech tags like [Music], [Silence], (sigh)
  if (/^(\[[^\]]+\]|\([^)]+\)|<[^>]+>)+$/i.test(cleaned)) return false;

  // Reject stray single-character artifacts (e.g., "S", "A", "I")
  const alnumOnly = cleaned.replace(/[^\p{L}\p{N}]/gu, '');
  if (alnumOnly.length <= 1) return false;

  const normalizedLower = normalizeTextForComparison(cleaned);
  if (!normalizedLower) return false;

  if (mode === 'HANDS_FREE') {
    if (HESITATION_FILLERS.has(normalizedLower)) {
      return false;
    }

    if (PHANTOM_HALLUCINATION_PHRASES.has(normalizedLower)) {
      return false;
    }

    // Ignore ultra-brief sub-220ms transient clicks/dings with <=2 chars
    if (durationMs > 0 && durationMs < 220 && alnumOnly.length <= 2) {
      return false;
    }

    // Echo guard: discard transcripts that closely match Marin's own speech tail right after playback ended
    if (
      lastAssistantSpeech &&
      lastAssistantSpeech.endedAt > 0 &&
      Date.now() - lastAssistantSpeech.endedAt <= ECHO_GUARD_WINDOW_MS &&
      normalizedLower.length >= 6
    ) {
      const normalizedAssistant = normalizeTextForComparison(lastAssistantSpeech.text);
      if (normalizedAssistant && normalizedAssistant.includes(normalizedLower)) {
        return false;
      }
    }
  }

  return true;
}
