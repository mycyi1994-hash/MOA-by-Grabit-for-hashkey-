import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heights } from './home/tankModel.ts';
import { COINS, ROSTER, outcomeOf } from './home/roster.ts';
import { STRINGS } from './i18n.ts';

const src = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('the seven agents carry the names the app gives them, each its own colour', () => {
  for (const r of ROSTER) assert.equal(r.name, STRINGS.en.agNick[r.rule]);
  assert.equal(new Set(ROSTER.map((r) => r.color)).size, 7);
  assert.deepEqual(COINS.map((c) => c.sym), ['BTC', 'ETH', 'HSK']);
});

test('the glass: depths fill the room in proportion, none thinner than can be read', () => {
  const h = heights([990, 930, 830, 903, 698, 697, 20], 560, 34);
  assert.ok(Math.abs(h.reduce((a, b) => a + b, 0) - 560) < 0.01);
  assert.equal(h[6], 34);
  assert.ok(h[0] > h[1] && h[1] > h[2] && Math.abs(h[0] / h[1] - 990 / 930) < 0.01);
  assert.deepEqual(heights([], 560, 34), []);
});

test('an agent the server has no year for has no amount', () => {
  assert.equal(outcomeOf(null, 'daily', 'BTC'), undefined);
  assert.equal(outcomeOf([], 'daily', 'BTC'), undefined);
});

test('every rule shown on the page is a line of the contract', () => {
  const sol = src('../contracts/src/MoaVault.sol').replace(/\s+/g, ' ');
  const body = /export const RULES = \[([\s\S]*?)\n\];/.exec(src('./home/Rule.tsx'))![1];
  const lines = [...body.matchAll(/'(.*)',$/gm)].map((m) => m[1].trim()).filter((l) => l && !l.startsWith('//'));
  assert.equal(lines.length, 7);
  for (const l of lines) assert.ok(sol.includes(l), l);
});

test('the checks are listed in the order the contract makes them', () => {
  const sol = src('../contracts/src/MoaVault.sol'), body = sol.slice(sol.indexOf('function _trade('));
  const at = ['revert NotAgent', 'revert SessionOver', 'revert MarketDisabled', '_checkFloor(m, true', 'revert TradeTooLarge', 'revert DailyCapExceeded'].map((x) => body.indexOf(x));
  assert.ok(at.every((x) => x > 0)); assert.deepEqual([...at].sort((a, b) => a - b), at);
});

test('the home page has no Korean', () => {
  for (const f of ['Home', 'Attack', 'HowArt', 'Ring', 'Rule', 'Scenes', 'Tank', 'kit', 'Glass', 'Pile']) assert.doesNotMatch(src(`./home/${f}.tsx`), /[가-힣]/, f);
});
