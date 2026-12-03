/** Namespaced, fault-tolerant wrapper around Web Storage. All data stays on the user's device. */
export const STORAGE_PREFIX = 'dailybalance:';

export interface LocalStore {
  get<T>(key: string, fallback: T, isValid?: (value: unknown) => value is T): T;
  set(key: string, value: unknown): boolean;
  remove(key: string): void;
  /** Deletes every DailyBalance key (schedules, preferences, theme). */
  clearAll(): number;
  keys(): string[];
}

export function createStore(storage: Storage | null | undefined): LocalStore {
  const safe = storage ?? null;
  const fullKey = (key: string) => `${STORAGE_PREFIX}${key}`;

  const listKeys = (): string[] => {
    if (!safe) return [];
    const result: string[] = [];
    for (let i = 0; i < safe.length; i++) {
      const k = safe.key(i);
      if (k?.startsWith(STORAGE_PREFIX)) result.push(k.slice(STORAGE_PREFIX.length));
    }
    return result;
  };
  const removeKey = (key: string): void => {
    try {
      safe?.removeItem(fullKey(key));
    } catch {
      /* storage unavailable */
    }
  };

  return {
    get<T>(key: string, fallback: T, isValid?: (value: unknown) => value is T): T {
      if (!safe) return fallback;
      try {
        const raw = safe.getItem(fullKey(key));
        if (raw === null) return fallback;
        const parsed: unknown = JSON.parse(raw);
        if (isValid && !isValid(parsed)) return fallback;
        return parsed as T;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      if (!safe) return false;
      try {
        safe.setItem(fullKey(key), JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    remove: removeKey,
    keys: listKeys,
    clearAll() {
      const keys = listKeys();
      for (const k of keys) removeKey(k);
      return keys.length;
    },
  };
}

/** Browser store; returns a no-op store when storage is blocked (private mode, disabled cookies). */
export function browserStore(): LocalStore {
  try {
    return createStore(typeof window !== 'undefined' ? window.localStorage : null);
  } catch {
    return createStore(null);
  }
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
