import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as cex from './cex.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
/** Runs `f` with fetch answered by `answer`; returns the addresses asked. */
async function on(answer: (url: string) => Response, f: () => Promise<void>): Promise<string[]> {
  const real = globalThis.fetch, asked: string[] = [];
  globalThis.fetch = (async (u: string) => { asked.push(String(u)); return answer(String(u)); }) as typeof fetch;
  try { await f(); } finally { globalThis.fetch = real; }
  return asked;
}

test('the names agents are hired and paid under stay; the prices come from a spot pair', async () => {
  const at = (s: string) => { const m = cex.MARKETS.find((x) => x.symbol === s)!; return [m.from, m.feed, m.kind]; };
  assert.deepEqual(at('BTCUSDT-PERPETUAL'), ['hashkey', 'BTCUSDT', 'spot']);
  assert.deepEqual(at('ETHUSDT-PERPETUAL'), ['hashkey', 'ETHUSDT', 'spot']);
  assert.deepEqual(at('HSKUSDT'), ['gate', 'HSK_USDT', 'spot']);
  assert.equal(new Set(cex.MARKETS.map((m) => m.base)).size, cex.MARKETS.length, 'one market a coin');
  // What a browser may have kept from when both pairs were listed.
  assert.equal(cex.marketBySymbol('ETHUSDT').base, 'ETH');
  assert.equal(cex.marketBySymbol('BNBUSDT'), cex.DEFAULT_MARKET);
  const asked = await on(() => json([[1_790_000_000_000, '1', '2', '0.5', '1.5', '10']]), async () => {
    assert.deepEqual(await cex.klines(cex.marketBySymbol('BTCUSDT-PERPETUAL'), '4h', 12), [{ time: 1_790_000_000, open: 1, high: 2, low: 0.5, close: 1.5, volume: 10 }]);
  });
  assert.match(asked[0], /klines\?symbol=BTCUSDT&interval=4h&limit=12$/);
});

test('HSK is read from Gate: candles, older pages and the price', async () => {
  const hsk = cex.marketBySymbol('HSKUSDT');
  const row = ['1790000000', '5', '0.06', '0.07', '0.05', '0.055', '100', 'true'];
  const asked = await on((u) => (u.includes('tickers') ? json([{ last: '0.06', change_percentage: '20', high_24h: '0.07', low_24h: '0.05', base_volume: '100', quote_volume: '6', highest_bid: '0.059', lowest_ask: '0.061' }]) : json([row])), async () => {
    assert.deepEqual(await cex.klines(hsk, '1w', 5), [{ time: 1_790_000_000, close: 0.06, high: 0.07, low: 0.05, open: 0.055, volume: 100 }]);
    await cex.klines(hsk, '1h', 1000, 1_790_000_000_000 - 1);
    const t = await cex.ticker(hsk);
    assert.equal(t.last, 0.06); assert.ok(Math.abs(t.open - 0.05) < 1e-12);
  });
  assert.ok(asked.every((u) => u.startsWith('https://api.gateio.ws/') && u.includes('HSK_USDT')));
  assert.match(asked[0], /interval=7d&limit=5$/);
  const [from, to] = /from=(\d+)&to=(\d+)$/.exec(asked[1])!.slice(1).map(Number);
  assert.equal(to, 1_789_999_999, 'a page ends just before the candles already held');
  assert.equal((to - from) / 3600, 999, 'and touches 1,000 of them, the most Gate serves at once');
});

test('a pair the exchange took off reads 0 there, and is no price here', async () => {
  const zero = (s: string) => ({ t: 1, s, c: '0', o: '0', h: '0', l: '0', v: '0', qv: '0', b: '0', a: '0' });
  await on((u) => (u.includes('gateio') ? json({}, 500) : json([zero('BTCUSDT'), { ...zero('ETHUSDT'), c: '1550', o: '1500' }, { ...zero('SOLUSDT'), c: '9' }])), async () => {
    await assert.rejects(cex.ticker(cex.marketBySymbol('BTCUSDT')), /no price/);
    assert.deepEqual(Object.keys(await cex.allTickers()), ['ETHUSDT-PERPETUAL'], 'only what has a price, under its name in Moa');
  });
});
