// Coins that fall, knock into each other and come to rest: circles, gravity and a little friction. Used by the glass
// vault (jar.ts) and by the heap at the foot of the page (Heap.tsx). Pure arithmetic, no page.
export interface Ball { x: number; y: number; vx: number; vy: number; r: number; a: number; /** Carried by hand: takes no part in the heap. */ held?: boolean }
/** The room: walls at left and right, a floor, and how round the two bottom corners are. No ceiling: things come in from above. */
export interface Room { left: number; right: number; floor: number; corner: number }

const G = 2100;
export const STEP = 1 / 120;

/** One step of the heap. `push`: a ball that shoves the others and is not shoved (the pointer). */
export function fall(all: Ball[], room: Room, push?: { x: number; y: number; r: number } | null): void {
  const free = all.filter((b) => !b.held);
  const was = free.map((b) => [b.x, b.y] as const);
  for (const b of free) { b.vy += G * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.vx *= 0.998; }
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < free.length; i++) {
      const a = free[i];
      for (let j = i + 1; j < free.length; j++) {
        const b = free[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = a.r + b.r - d;
        if (over <= 0) continue;
        const nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, sum = ma + mb;
        a.x -= (nx * over * mb) / sum; a.y -= (ny * over * mb) / sum;
        b.x += (nx * over * ma) / sum; b.y += (ny * over * ma) / sum;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel >= 0) continue;
        const p = rel * (rel < -140 ? 1.28 : 1);
        a.vx += (nx * p * mb) / sum; a.vy += (ny * p * mb) / sum;
        b.vx -= (nx * p * ma) / sum; b.vy -= (ny * p * ma) / sum;
      }
      if (push) {
        const dx = a.x - push.x, dy = a.y - push.y, d = Math.hypot(dx, dy) || 1, over = a.r + push.r - d;
        if (over > 0) { a.x += (dx / d) * over; a.y += (dy / d) * over; a.vx += (dx / d) * over * 9; a.vy += (dy / d) * over * 9; }
      }
      wall(a, room);
    }
  }
  free.forEach((b, i) => {
    // A coin held up by others does not fall, whatever gravity added to its speed: a slow one goes as fast as it went.
    const mx = (b.x - was[i][0]) / STEP, my = (b.y - was[i][1]) / STEP, v = Math.hypot(b.vx, b.vy);
    if (v < 160 && Math.hypot(mx, my) < v) { b.vx = mx; b.vy = my; }
    b.a += (b.vx / b.r) * STEP;
  });
}

function wall(b: Ball, { left, right, floor, corner }: Room) {
  if (b.x < left + b.r) { b.x = left + b.r; b.vx = Math.abs(b.vx) * 0.4; }
  if (b.x > right - b.r) { b.x = right - b.r; b.vx = -Math.abs(b.vx) * 0.4; }
  if (b.y > floor - b.r) { b.y = floor - b.r; b.vy = b.vy > 140 ? -b.vy * 0.34 : 0; b.vx *= 0.985; }
  if (corner <= b.r || b.y < floor - corner) return;
  // In a rounded corner the wall is a quarter circle around (cx, cy).
  const cx = b.x < left + corner ? left + corner : b.x > right - corner ? right - corner : null;
  if (cx === null) return;
  const cy = floor - corner, dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), most = corner - b.r;
  if (d <= most) return;
  const nx = dx / d, ny = dy / d, out = b.vx * nx + b.vy * ny;
  b.x = cx + nx * most; b.y = cy + ny * most;
  if (out > 0) { b.vx -= nx * out * 1.2; b.vy -= ny * out * 1.2; }
}

/** Nothing is moving any more. */
export const atRest = (all: Ball[]) => all.every((b) => b.held || Math.hypot(b.vx, b.vy) < 26);
/** The heap where it ends up, without showing the fall (for a viewer who asked for less motion). */
export function settle(all: Ball[], room: Room, steps = 900): void { for (let i = 0; i < steps; i++) fall(all, room); }

export type CoinKind = 'USDT' | 'BTC' | 'ETH' | 'HSK';
/**
 * What a vault holds as coins of one size: how many dollars one coin stands for (1, 2, 5, 10, 20, 50 …, the first that
 * keeps the heap to `most` coins) and the coins themselves. Anything worth having is at least one coin; dust is none.
 */
export function coinsFor(held: { kind: CoinKind; usd: number }[], most = 34): { unit: number; coins: CoinKind[] } {
  const total = held.reduce((s, h) => s + h.usd, 0);
  let unit = 1;
  for (let i = 0; total / unit > most; i++) unit *= i % 3 === 1 ? 2.5 : 2;
  return { unit, coins: held.flatMap((h) => Array<CoinKind>(h.usd < unit / 100 ? 0 : Math.max(1, Math.round(h.usd / unit))).fill(h.kind)) };
}
