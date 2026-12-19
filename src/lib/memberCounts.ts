import { useEffect, useState } from 'react';
import { PublicProfile } from '../types';
import { auth } from '../firebase';

/*
 * How many members we have, without saying who they are. Counted by the
 * website server from every active member, so the numbers are the same for
 * visitors, Komar, Piştîwan and Pêşeng members alike.
 */

export interface PlaceStats {
  total: number;
  byChapter: Record<string, number>;
  byCity: Record<string, Record<string, number>>;
  byAdministration: Record<string, number>;
}

let placeCache: { at: number; p: Promise<PlaceStats | null> } | null = null;
const loadPlaces = () => {
  if (!placeCache || Date.now() - placeCache.at > 120_000) {
    placeCache = { at: Date.now(), p: fetch('/api/place-stats').then((r) => (r.ok ? r.json() : null)).catch(() => null) };
  }
  return placeCache.p;
};

export const usePlaceStats = () => {
  const [stats, setStats] = useState<PlaceStats | null>(null);
  useEffect(() => {
    let alive = true;
    const get = () => loadPlaces().then((d) => { if (alive && d) setStats(d); });
    get();
    const t = window.setInterval(get, 150_000);
    return () => { alive = false; window.clearInterval(t); };
  }, []);
  return stats;
};

/**
 * Stand-ins for counting: one nameless entry per active member in each
 * province or country, so the maps, rankings and counters can count members
 * without anyone's details being sent to the browser.
 */
export const countEntries = (stats: PlaceStats | null): PublicProfile[] => {
  if (!stats) return [];
  return Object.entries(stats.byChapter || {}).flatMap(([chapterId, n]) =>
    Array.from({ length: n }, (_, i) => ({ id: `count-${chapterId}-${i}`, userId: '', displayName: '', chapterId } as unknown as PublicProfile)));
};

/** Numbers of Pêşeng, Piştîwan and Komar members, for signed-in members only. */
export type TierTotals = { peshang: number; pishtiwan: number; komar: number; unknown: number };
export interface TierStats { total: TierTotals; byChapter: Record<string, TierTotals>; members: number }

export const useTierStats = (enabled: boolean) => {
  const [stats, setStats] = useState<TierStats | null>(null);
  const uid = auth.currentUser?.uid || '';
  useEffect(() => {
    if (!enabled || !uid) { setStats(null); return; }
    let alive = true;
    (async () => {
      try {
        const token = await auth.currentUser!.getIdToken();
        const r = await fetch('/api/tier-stats', { headers: { authorization: `Bearer ${token}` } });
        if (r.ok && alive) setStats(await r.json());
      } catch { /* offline */ }
    })();
    return () => { alive = false; };
  }, [enabled, uid]);
  return stats;
};
