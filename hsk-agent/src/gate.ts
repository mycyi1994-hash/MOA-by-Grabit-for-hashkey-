// Gate spot candles (public, CORS open). Used for the DEX chart (HSKSwap has too few swaps for candles)
// and for the strategy backtests. Row: [time s, quote volume, close, high, low, open, base volume, closed].
import type { Asset } from './intent.ts';
import type { Candle, Ticker } from './cex.ts';

export const GATE_PAIR: Record<Asset, string> = { HSK: 'HSK_USDT', ETH: 'ETH_USDT', BTC: 'BTC_USDT' };
export type GateInterval = '1m' | '15m' | '1h' | '4h' | '1d' | '7d';
export const GATE_SECONDS: Record<GateInterval, number> = { '1m': 60, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400, '7d': 604800 };
/** How long one request to Gate may take (with no deadline a silent server holds a request for five minutes). */
const TIMEOUT_MS = 20_000;

/** Oldest first. With `to` (seconds), returns the `limit` bars ending there (Gate rejects limit together with from/to, and a range that
 *  touches more than 1000 bars, both ends counted). */
export async function gateCandles(asset: Asset, interval: GateInterval, limit = 500, to?: number): Promise<Candle[]> {
  const q = to
    ? `from=${to - (limit - 1) * GATE_SECONDS[interval]}&to=${to}`
    : `limit=${limit}`;
  const r = await fetch(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${GATE_PAIR[asset]}&interval=${interval}&${q}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!r.ok) throw new Error(`Gate HTTP ${r.status}`);
  const rows = (await r.json()) as string[][];
  return rows
    .map((x) => ({ time: Number(x[0]), close: +x[2], high: +x[3], low: +x[4], open: +x[5], volume: +x[6] }))
    .filter((c) => c.close > 0);
}

/** The price now and its 24 hours, for a pair as Gate names it (HSK_USDT). */
export async function gateTicker(pair: string): Promise<Ticker> {
  const r = await fetch(`https://api.gateio.ws/api/v4/spot/tickers?currency_pair=${pair}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Gate HTTP ${r.status}`);
  const x = ((await r.json()) as Record<string, string>[])[0], last = Number(x?.last);
  if (!(last > 0)) throw new Error(`Gate: no price for ${pair}`);
  return { last, open: last / (1 + Number(x.change_percentage) / 100), high: +x.high_24h, low: +x.low_24h, volBase: +x.base_volume, volUsdt: +x.quote_volume, bid: +x.highest_bid, ask: +x.lowest_ask, at: Date.now() };
}

/**
 * Daily candles of any coin's USDT pair between two times (seconds), oldest first. Gate serves at most 1000 points
 * per request, so a long range is fetched in pieces. A coin Gate does not list returns an empty list.
 */
export async function gateDailyRange(base: string, from: number, to: number): Promise<Candle[]> {
  const DAY = GATE_SECONDS['1d'], STEP = 990 * DAY;
  const out: Candle[] = [];
  for (let a = from; a < to; a += STEP + DAY) {
    const r = await fetch(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${base}_USDT&interval=1d&from=${a}&to=${Math.min(to, a + STEP)}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!r.ok) { if (out.length || r.status !== 400) throw new Error(`Gate HTTP ${r.status}`); return []; }
    for (const x of (await r.json()) as string[][]) out.push({ time: Number(x[0]), close: +x[2], high: +x[3], low: +x[4], open: +x[5], volume: +x[6] });
  }
  return out.filter((c, i) => c.close > 0 && (i === 0 || c.time > out[i - 1].time));
}
