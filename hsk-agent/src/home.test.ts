import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atRest, coinsFor, settle, type Ball } from './home/heap.ts';
import { COPY } from './home/copy.ts';

test('the glass vault shows its money as coins of one size', () => {
  const now = coinsFor([{ kind: 'USDT', usd: 27.44 }, { kind: 'ETH', usd: 1.02 }]);
  assert.equal(now.unit, 1);
  assert.equal(now.coins.length, 28);
  assert.equal(now.coins.filter((c) => c === 'ETH').length, 1);
  // A coin stands for 1, 2, 5, 10, 20, 50 … dollars, never something in between.
  assert.deepEqual([30, 60, 150, 300, 600, 1500, 3000].map((usd) => coinsFor([{ kind: 'USDT', usd }]).unit), [1, 2, 5, 10, 20, 50, 100]);
  // Dust is not a coin; a small holding beside a big one is.
  assert.deepEqual(coinsFor([{ kind: 'USDT', usd: 20 }, { kind: 'HSK', usd: 0.001 }]).coins.includes('HSK'), false);
  assert.equal(coinsFor([{ kind: 'USDT', usd: 300 }, { kind: 'BTC', usd: 1 }]).coins.filter((c) => c === 'BTC').length, 1);
  assert.deepEqual(coinsFor([]).coins, []);
});

test('the heap comes to rest inside the room, corners included', () => {
  const room = { left: 78, right: 422, floor: 492, corner: 70 };
  const all: Ball[] = Array.from({ length: 34 }, (_, i) => ({ x: 120 + ((i * 0.381966) % 1) * 260, y: 60 - i * 46, vx: 0, vy: 0, r: 22, a: 0 }));
  settle(all, room, 1200);
  assert.ok(atRest(all));
  for (const b of all) {
    assert.ok(b.x >= room.left + b.r - 1 && b.x <= room.right - b.r + 1 && b.y <= room.floor - b.r + 1, `${b.x},${b.y}`);
    if (b.y > room.floor - room.corner && b.x < room.left + room.corner) assert.ok(Math.hypot(b.x - (room.left + room.corner), b.y - (room.floor - room.corner)) <= room.corner - b.r + 3);
  }
  // The heap leaves room for the agent over it.
  assert.ok(Math.min(...all.map((b) => b.y)) > 262);
});

test('both languages say the same things', () => {
  const shape = (x: unknown): unknown => (Array.isArray(x) ? x.map(shape) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
  assert.deepEqual(shape(COPY.ko), shape(COPY.en));
});
