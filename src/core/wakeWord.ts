import { WakeSessionState } from './types';

export const WAKE_IDLE_TIMEOUT_MS = 8000;

const DEFAULT_WAKE_PATTERNS: Array<{ phrase: string; regex: RegExp }> = [
  { phrase: 'hey arvis', regex: /\bhey[\s,]+arvis\b/i },
  { phrase: 'hey jarvis', regex: /\bhey[\s,]+jarvis\b/i },
  { phrase: 'ok jarvis', regex: /\bok(?:ay)?[\s,]+jarvis\b/i },
  { phrase: 'ok arvis', regex: /\bok(?:ay)?[\s,]+arvis\b/i },
  { phrase: 'arvis', regex: /^\s*arvis\b/i },
  { phrase: 'jarvis', regex: /^\s*jarvis\b/i },
];

export interface WakeMatchResult {
  matched: boolean;
  matchedPhrase: string | null;
  strippedCommand: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Matches custom user wake word (e.g., "Hey Guy") as well as built-in "Hey Arvis" / "Hey Jarvis".
 * Extracts any command spoken immediately after the wake phrase.
 */
export function matchWakeWord(transcript: string, customWakeWord?: string): WakeMatchResult {
  const normalized = transcript.trim();
  if (!normalized) {
    return { matched: false, matchedPhrase: null, strippedCommand: '' };
  }

  const customCleaned = customWakeWord?.trim();
  if (customCleaned && customCleaned.length >= 2) {
    const tokens = customCleaned.split(/\s+/).map(escapeRegExp).join('[\\s,]+');
    const customRegex = new RegExp(`\\b${tokens}\\b`, 'i');
    const customMatch = customRegex.exec(normalized);
    if (customMatch) {
      const after = normalized
        .slice(customMatch.index + customMatch[0].length)
        .replace(/^[\s,.:;!?-]+/, '')
        .trim();
      return {
        matched: true,
        matchedPhrase: customCleaned.toLowerCase(),
        strippedCommand: after,
      };
    }
  }

  for (const pattern of DEFAULT_WAKE_PATTERNS) {
    const match = pattern.regex.exec(normalized);
    if (match) {
      const after = normalized
        .slice(match.index + match[0].length)
        .replace(/^[\s,.:;!?-]+/, '')
        .trim();
      return {
        matched: true,
        matchedPhrase: pattern.phrase,
        strippedCommand: after,
      };
    }
  }

  return { matched: false, matchedPhrase: null, strippedCommand: normalized };
}

export function createInitialWakeState(): WakeSessionState {
  return {
    phase: 'standby',
    remainingMs: 0,
    lastHeardPhrase: null,
    activatedAt: null,
  };
}

export function activateWakeSession(phrase: string, now = Date.now()): WakeSessionState {
  return {
    phase: 'active',
    remainingMs: WAKE_IDLE_TIMEOUT_MS,
    lastHeardPhrase: phrase,
    activatedAt: now,
  };
}

/**
 * Advances the 8-second idle countdown. Returns to temporary standby (no-action mode)
 * automatically once remainingMs reaches 0.
 */
export function advanceWakeCountdown(state: WakeSessionState, deltaMs: number): WakeSessionState {
  if (state.phase !== 'active') {
    return state;
  }
  const nextRemaining = Math.max(0, state.remainingMs - Math.max(0, deltaMs));
  if (nextRemaining === 0) {
    return {
      phase: 'standby',
      remainingMs: 0,
      lastHeardPhrase: state.lastHeardPhrase,
      activatedAt: null,
    };
  }
  return {
    ...state,
    remainingMs: nextRemaining,
  };
}
