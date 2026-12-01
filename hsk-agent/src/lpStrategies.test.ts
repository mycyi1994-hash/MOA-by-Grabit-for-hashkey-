import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LP_STRATEGIES, strategyPlan } from './lpStrategies.ts';

test('every strategy fits the pool: steps a multiple of 60, 3 to 20 a side, the same count on both sides', () => {
  for (const s of LP_STRATEGIES) {
    const p = strategyPlan(s);
    assert.equal(p.step % 60, 0, s.id);
    assert.ok(p.perSide >= 3 && p.perSide <= 20, s.id);
    assert.equal(p.perSideUp, p.perSide, s.id);
    assert.equal(p.goal, s.goal);
  }
});

test('ids are unique and every goal has at least one strategy', () => {
  assert.equal(new Set(LP_STRATEGIES.map((s) => s.id)).size, LP_STRATEGIES.length);
  for (const g of ['buy', 'sell', 'both']) assert.ok(LP_STRATEGIES.some((s) => s.goal === g), g);
});

test('a strategy opened from the market or the board is the studio\'s pick: presetPlan round-trips through strategyOf on every pool coin', async () => {
  const { presetPlan, strategyOf, hasPool, lpStrategyById } = await import('./lpStrategies.ts');
  const { defaultPlan } = await import('./lp.ts');
  for (const asset of ['BTC', 'ETH', 'HSK'] as const) {
    assert.ok(hasPool(asset), asset);
    for (const s of LP_STRATEGIES) {
      const p = presetPlan(asset, s);
      assert.equal(strategyOf(p), s.id, `${asset} ${s.id}`);
      assert.equal(p.asset, asset);
      // no amounts: the studio asks for them, from the user's own wallet
      assert.equal(p.usdt, 0); assert.equal(p.coin, 0); assert.equal(p.weights, undefined);
      assert.equal(lpStrategyById(s.id), s);
    }
    // a plain studio (the pool strip's "+") is no strategy
    assert.equal(strategyOf(defaultPlan(asset)), null);
  }
});

test('only the coins with an HSKSwap pool have liquidity strategies', async () => {
  const { hasPool } = await import('./lpStrategies.ts');
  for (const c of ['SOL', 'DOGE', 'btc', '', 'all']) assert.equal(hasPool(c), false, c);
});

test('a plan changed after picking (another width, one side longer) is no longer that strategy', async () => {
  const { presetPlan, strategyOf } = await import('./lpStrategies.ts');
  const p = presetPlan('BTC', LP_STRATEGIES[0]);
  assert.equal(strategyOf({ ...p, perSide: p.perSide + 1, perSideUp: p.perSide + 1 }), null);
  assert.equal(strategyOf({ ...p, perSideUp: p.perSide + 2 }), null);
  assert.equal(strategyOf({ ...p, shape: 'curve' }), null);
});
