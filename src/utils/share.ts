import { isCategoryId, type CategoryId } from '../data/categories';
import { MINUTES_PER_DAY } from './time';
import { sanitizeText } from './validation';

/**
 * Share links carry a whole schedule in the URL fragment (after "#").
 * Browsers never send the fragment to a server, so sharing needs no backend and no upload.
 */
export const SHARE_PARAM = 'plan';
export const MAX_SHARED_ENTRIES = 100;
const MAX_TOKEN_LENGTH = 20_000;
const FORMAT_VERSION = 1;

export interface SharedEntry {
  name: string;
  category: CategoryId;
  /** Minutes after midnight (0–1439). */
  start: number;
  end: number;
}

export interface SharedSchedule {
  name: string;
  entries: SharedEntry[];
}

const isMinuteOfDay = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < MINUTES_PER_DAY;

export function encodeSharedSchedule(schedule: SharedSchedule): string {
  const payload = {
    v: FORMAT_VERSION,
    n: schedule.name,
    e: schedule.entries.map((entry) => [entry.name, entry.category, entry.start, entry.end]),
  };
  let binary = '';
  for (const byte of new TextEncoder().encode(JSON.stringify(payload))) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Returns null for anything that is not a complete, valid schedule — link contents are untrusted input. */
export function decodeSharedSchedule(token: string): SharedSchedule | null {
  if (token.length === 0 || token.length > MAX_TOKEN_LENGTH || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!data || typeof data !== 'object') return null;

    const { v, n, e } = data as { v?: unknown; n?: unknown; e?: unknown };
    if (v !== FORMAT_VERSION || typeof n !== 'string' || !Array.isArray(e) || e.length > MAX_SHARED_ENTRIES) return null;

    const entries: SharedEntry[] = [];
    for (const item of e) {
      if (!Array.isArray(item) || item.length !== 4) return null;
      const [rawName, category, start, end] = item as unknown[];
      if (typeof rawName !== 'string' || !isCategoryId(category) || !isMinuteOfDay(start) || !isMinuteOfDay(end)) return null;
      const name = sanitizeText(rawName);
      if (name.length === 0) return null;
      entries.push({ name, category, start, end });
    }
    return { name: sanitizeText(n) || 'Shared schedule', entries };
  } catch {
    return null;
  }
}

/** Extracts the share token from a location hash such as "#plan=abc". */
export function readShareToken(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get(SHARE_PARAM);
  return token && token.length > 0 ? token : null;
}
