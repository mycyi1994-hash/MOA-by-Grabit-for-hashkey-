// Public market data (no API key) for every coin the app follows: HashKey Global's spot pairs, and Gate's for HSK.
// HashKey Global took its BTC and ETH perpetuals and most USDT pairs (HSK/USDT among them) off the exchange around
// 21 Dec 2026: their candles are empty and their price reads 0. What is left there is BTC/USDT, ETH/USDT and pairs
// against the dollar. HSK is read from Gate, not from HashKey's HSK/USD: over 14 days of recorded pool prices the
// HSKSwap pool the agents trade in stayed closer to Gate's (spread of the gap 1.0%, against 3.7% for HSK/USD).
import { gateCandles, gateTicker, type GateInterval } from './gate.ts';
import type { Asset } from './intent.ts';

const BASE = 'https://api-glb.hashkey.com';

/**
 * A coin's market. `symbol` is its name inside Moa and never changes: agent ids are made of it, people hired agents
 * by those ids, and their hashes are on chain (budgets and creator fees, MoaVault). `feed` is the pair its prices are
 * read from now, on `from`. So BTC is still called BTCUSDT-PERPETUAL and is read from HashKey's BTCUSDT spot pair.
 */
export interface Market { symbol: string; base: string; kind: 'perp' | 'spot'; mult: number; feed: string; from: 'hashkey' | 'gate'; quote: 'USDT' | 'USD' }
const spot = (base: string, quote: Market['quote'], symbol = `${base}USDT`): Market => ({ symbol, base, kind: 'spot', mult: 1, feed: `${base}${quote}`, from: 'hashkey', quote });
export const MARKETS: Market[] = [
  spot('BTC', 'USDT', 'BTCUSDT-PERPETUAL'), spot('ETH', 'USDT', 'ETHUSDT-PERPETUAL'),
  { ...spot('HSK', 'USDT'), feed: 'HSK_USDT', from: 'gate' },
  ...['SOL', 'XRP', 'DOGE', 'SUI', 'AVAX', 'LINK'].map((b) => spot(b, 'USD')),
];
/** The perpetuals the funding card asks about. The exchange took them off: the reads end in `Gone` and the
 *  card says there is no perpetual. Listed again, it shows the funding again. */
export const PERPS: Market[] = ['BTC', 'ETH'].map((base) => ({ symbol: `${base}USDT-PERPETUAL`, base, kind: 'perp', mult: 0.001, feed: `${base}USDT-PERPETUAL`, from: 'hashkey', quote: 'USDT' }));
export const DEFAULT_MARKET = MARKETS[0];
/** A market by its name in Moa, or by the pair it reads (a browser may have kept BTCUSDT from when both were listed). */
export const marketBySymbol = (s: string) => MARKETS.find((m) => m.symbol === s) ?? MARKETS.find((m) => m.feed === s) ?? DEFAULT_MARKET;

export interface Ticker { last: number; open: number; high: number; low: number; volBase: number; volUsdt: number; bid: number; ask: number; at: number }
export interface Candle { time: number; open: number; high: number; low: number; close: number; volume: number }
export type Interval = '1m' | '15m' | '1h' | '4h' | '1d' | '1w';

/** Same-origin proxy first (vite dev/preview), then the public API directly (static hosting). */
const SOURCES = typeof window === 'undefined' ? [BASE] : ['./hk', BASE];
let working: string | undefined;

/** The exchange answers 404: it has no such thing any more (its funding pages went when the perpetuals did). */
export class Gone extends Error {}

async function get<T>(path: string): Promise<T> {
  let last: unknown;
  for (const base of working ? [working] : SOURCES) {
    try {
      const r = await fetch(base + path, { signal: AbortSignal.timeout(8000) });
      if (!(r.headers.get('content-type') ?? '').includes('json') && r.ok) throw new Error('not JSON (no proxy here)');
      if (r.status === 404) throw new Gone('HashKey Global HTTP 404');
      if (!r.ok) throw new Error(`HashKey Global HTTP ${r.status}`);
      const j = (await r.json()) as T;
      working = base;
      return j;
    } catch (e) { if (!(last instanceof Gone)) last = e; }
  }
  working = undefined;
  throw last instanceof Error ? last : new Error(String(last));
}

type RawTicker = { t: number; s: string; c: string; o: string; h: string; l: string; v: string; qv: string; b: string; a: string };
const toTicker = (x: RawTicker, mult: number): Ticker => ({ last: +x.c, open: +x.o, high: +x.h, low: +x.l, volBase: +x.v * mult, volUsdt: +x.qv, bid: +x.b, ask: +x.a, at: x.t });

const GATE_IV: Record<Interval, GateInterval> = { '1m': '1m', '15m': '15m', '1h': '1h', '4h': '4h', '1d': '1d', '1w': '7d' };

/** The price now and its 24 hours. A pair the exchange has taken off reads 0 there: that is an error here, never a price. */
export async function ticker(m: Market = DEFAULT_MARKET): Promise<Ticker> {
  if (m.from === 'gate') return gateTicker(m.feed);
  const [x] = await get<RawTicker[]>(`/quote/v1/ticker/24hr?symbol=${m.feed}`);
  if (!x || !(+x.c > 0)) throw new Error(`HashKey Global: no price for ${m.feed}`);
  return toTicker(x, m.mult);
}

/** Last price and 24h change for every market in the picker (HashKey's in one call, Gate's one each). One without a price is left out. */
export async function allTickers(): Promise<Record<string, Ticker>> {
  const out: Record<string, Ticker> = {};
  const [all] = await Promise.all([
    get<RawTicker[]>('/quote/v1/ticker/24hr').catch(() => [] as RawTicker[]),
    ...MARKETS.filter((m) => m.from === 'gate').map((m) => gateTicker(m.feed).then((t) => { out[m.symbol] = t; }, () => undefined)),
  ]);
  for (const x of all) {
    const m = MARKETS.find((k) => k.from === 'hashkey' && k.feed === x.s);
    if (m && +x.c > 0) out[m.symbol] = toTicker(x, m.mult);
  }
  return out;
}

/** Candles oldest first. `endTime` (ms) pages back into history. */
export async function klines(m: Market, interval: Interval, limit = 500, endTime?: number): Promise<Candle[]> {
  if (m.from === 'gate') return gateCandles(m.base as Asset, GATE_IV[interval], limit, endTime ? Math.floor(endTime / 1000) : undefined);
  const xs = await get<(string | number)[][]>(`/quote/v1/klines?symbol=${m.feed}&interval=${interval}&limit=${limit}${endTime ? `&endTime=${endTime}` : ''}`);
  return xs.map((k) => ({ time: Math.floor(Number(k[0]) / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
}

/* ---------- funding (perpetuals only) ---------- */

/** One funding settlement: when (ms) and the rate paid by longs to shorts for the 8 hours before it (0.0001 = 0.01%). */
export interface Funding { t: number; rate: number }
/** The rate that will be paid at the next settlement, and when that is (ms). */
export interface FundingNow { rate: number; next: number }
/** The perpetual of a coin (BTC and ETH; HSK never had one). */
export const perpOf = (base: string): Market | undefined => PERPS.find((m) => m.base === base);
/** HashKey Global settles funding every 8 hours. */
export const FUNDING_EVERY_MS = 8 * 3_600_000;
/** The most settlements one request returns (a larger limit is refused). */
export const FUNDING_MAX = 100;

const FUNDING_TTL = 5 * 60_000;
const fundingCache = new Map<string, { at: number; p: Promise<unknown> }>();
/** One answer per key for five minutes: funding moves once in 8 hours. A failed read is not kept. */
function kept<T>(key: string, read: () => Promise<T>, now = Date.now()): Promise<T> {
  const hit = fundingCache.get(key);
  if (hit && now - hit.at < FUNDING_TTL) return hit.p as Promise<T>;
  const p = read();
  fundingCache.set(key, { at: now, p });
  p.catch(() => { if (fundingCache.get(key)?.p === p) fundingCache.delete(key); });
  return p;
}
/** Forget what was read (tests). */
export const clearFunding = () => fundingCache.clear();

/** The last settlements of a perpetual, oldest first (at most FUNDING_MAX). A row that is not a number is left out. */
export function fundingHistory(m: Market, limit = FUNDING_MAX): Promise<Funding[]> {
  if (m.kind !== 'perp') return Promise.reject(new Error(`${m.symbol} is not a perpetual: no funding`));
  const n = Math.max(1, Math.min(FUNDING_MAX, Math.floor(limit)));
  return kept(`h:${m.symbol}:${n}`, async () => {
    const xs = await get<{ settleTime: string; settleRate: string }[] | { msg?: string }>(`/api/v1/futures/historyFundingRate?symbol=${m.symbol}&limit=${n}`);
    if (!Array.isArray(xs)) throw new Error(`HashKey Global funding: ${xs.msg ?? 'no data'}`);
    return xs.map((x) => ({ t: Number(x.settleTime), rate: Number(x.settleRate) })).filter((x) => x.t > 0 && Number.isFinite(x.rate)).sort((a, b) => a.t - b.t);
  });
}

/** The rate now (what the next settlement will pay) and when it settles. */
export function fundingNow(m: Market): Promise<FundingNow> {
  if (m.kind !== 'perp') return Promise.reject(new Error(`${m.symbol} is not a perpetual: no funding`));
  return kept(`n:${m.symbol}`, async () => {
    const xs = await get<{ symbol: string; rate: string; nextSettleTime: string }[] | { msg?: string }>(`/api/v1/futures/fundingRate?symbol=${m.symbol}&timestamp=${Date.now()}`);
    const x = Array.isArray(xs) ? xs.find((r) => r.symbol === m.symbol) : undefined;
    const rate = Number(x?.rate), next = Number(x?.nextSettleTime);
    if (!x || !Number.isFinite(rate) || !(next > 0)) throw new Error(`HashKey Global funding: ${Array.isArray(xs) ? 'no rate' : xs.msg ?? 'no data'}`);
    return { rate, next };
  });
}
