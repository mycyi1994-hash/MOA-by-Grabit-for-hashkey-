// What the home page reads: the vault Moa's agent trades from (HSK Chain), its trades (the explorer), what its contract refuses,
// prices (the pools and Gate) and scored agents (Moa's server). Each is asked once a visit however many parts show it,
// and a part whose source does not answer says so or is left out; nothing is filled in.
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Agent } from '../agents.ts';
import { loadQuotes, type Quote } from '../market.ts';
import { SHOWCASE_VAULT } from '../routes.ts';
import type { ProbeResult } from '../vaultProbe.ts';
import type { VaultEvent } from '../vaultRead.ts';

/** undefined: still asking; null: no answer. */
export type Read<T> = T | null | undefined;

function once<T>(ask: () => Promise<T>): () => Promise<T | null> {
  let p: Promise<T | null> | undefined;
  return () => (p ??= ask().catch(() => { p = undefined; return null; }));
}
export type Trade = Extract<VaultEvent, { k: 'trade' }>;
export const trades = once(async (): Promise<Trade[]> => {
  const { readVault, vaultHistory } = await import('../vaultRead.ts');
  const v = await readVault(SHOWCASE_VAULT);
  return (await vaultHistory(v.address, v.owner)).filter((e): e is Trade => e.k === 'trade');
});
export const scored = once(async (): Promise<Agent[]> => {
  // The server scores its lists when it starts, which can take minutes: a visitor to this page does not wait for that.
  const got = await (await import('../agentsClient.ts')).fromCache('', 25_000);
  if (!got) throw new Error('no scores');
  return got.agents;
});
/** The vault test (src/vaultProbe.ts) on the same vault: six simulated calls, nothing sent. Asked once, or `again` when pressed. */
let tested: Promise<ProbeResult | null> | undefined;
export function attack(again = false): Promise<ProbeResult | null> {
  if (!tested || again) {
    const mine: Promise<ProbeResult | null> = (async () => {
      const [{ runProbe, strangerFrom }, { chain }] = await Promise.all([import('../vaultProbe.ts'), import('../VaultProbe.tsx')]);
      return runProbe(chain, SHOWCASE_VAULT, strangerFrom(crypto.getRandomValues(new Uint8Array(20)), [SHOWCASE_VAULT]));
    })().catch(() => { if (tested === mine) tested = undefined; return null; });
    tested = mine;
  }
  return tested;
}
/** The same answer, for a part that only shows it. */
export const attackOnce = () => attack();

/** A read that starts when `on` (its part of the page is near). */
export function useRead<T>(ask: () => Promise<T | null>, on = true): Read<T> {
  const [v, setV] = useState<Read<T>>(undefined);
  useEffect(() => {
    if (!on) return;
    let alive = true;
    void ask().then((x) => { if (alive) setV(x); });
    return () => { alive = false; };
  }, [ask, on]);
  return v;
}

/** The three pools' prices, again every 30 seconds while the page is in front. */
export function usePrices(): Quote[] {
  const [q, setQ] = useState<Quote[]>([]);
  useEffect(() => {
    let alive = true;
    const ask = () => { if (!document.hidden) loadQuotes().then((x) => { if (alive) setQ(x); }, () => undefined); };
    ask();
    const id = setInterval(ask, 30_000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  return q;
}

/** Whether an element has come into view (`share` of it), or come near it (`margin`). Stays true once it has. */
export function useSeen<T extends Element>(share = 0.35, margin = '0px'): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true); }, { threshold: share, rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen, share, margin]);
  return [ref, seen];
}

/** Whether the window matches, now and as it changes. */
export function useNarrow(query: string): boolean {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query), f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

export const dollars = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`;
/** A coin's price: whole dollars when it is large, four figures after the point when it is small. */
export const priceText = (v: number) => `$${v.toLocaleString('en-US', { maximumFractionDigits: v >= 1000 ? 0 : v >= 1 ? 2 : 4 })}`;
export const pct = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(d)}%`;
