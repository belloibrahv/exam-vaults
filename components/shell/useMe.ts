'use client';

import { useCallback, useEffect, useState } from 'react';

export interface MeSummary {
  id: string;
  name: string;
  role: string;
  totalXP: number;
  level: number;
  levelPercent: number;
  xpToNext: number;
  rank: string;
  streak: number;
  longestStreak: number;
  missions: { completed: number; total: number } | null;
}

const EVENT = 'ev:me:refresh';

/** Ask every mounted shell widget to refetch (after XP-earning actions). */
export function refreshMe() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

export function useMe() {
  const [me, setMe] = useState<MeSummary | null>(null);
  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/me', { cache: 'no-store' });
      if (res.ok) setMe(await res.json());
    } catch {
      /* shell widgets are non-critical */
    }
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [load]);
  return me;
}
