// The glass vault on the first screen, as a small stage: real coins lie in it, Moa's agent floats over them, and four
// scenes show what the contract lets through. A trade leaves by the side pipe and its coin comes back; money carried to
// the lid does not get out; a bundle over the limit does not fit the pipe; the lid opens for the owner alone.
// It draws by moving elements it is given; React only names the scene. Coordinates are the stage's own (WORLD square),
// scaled to the space there is.
import { STEP, atRest, fall, settle, type Ball, type CoinKind, type Room } from './heap.ts';
import { moving } from './still.ts';

export type SceneId = 'trade' | 'withdraw' | 'over' | 'owner';
export const SCENES: SceneId[] = ['trade', 'withdraw', 'over', 'owner'];
export const PASSES: Record<SceneId, boolean> = { trade: true, withdraw: false, over: false, owner: true };

export const WORLD = 560;
const R = 22;
const ROOM: Room = { left: 78, right: 422, floor: 492, corner: 70 };
const HOME = { x: 250, y: 208 };
const PIPE_Y = 262;
const HOLD = 50;   // how far under the agent a carried coin hangs

interface Coin extends Ball { kind: CoinKind; el: HTMLElement; fade: number }
interface Tween { t0: number; ms: number; step: (p: number) => void; done: () => void }
class Stopped extends Error {}

const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const rush = (p: number) => p * p;

export class Jar {
  private coins: Coin[] = [];
  private tweens = new Set<Tween>();
  private at = { ...HOME };
  private raf = 0; private last = 0; private rest = 0; private quiet = 0;
  private run = 0; private seen = true; private bought: CoinKind = 'ETH'; private sellNext = false;
  constructor(private stage: HTMLElement, private pile: HTMLElement, private agent: HTMLElement) { this.place(); }

  /** Fill the vault: the owner's lid opens, the coins drop in, the lid shuts. Or they simply lie there when things may not move. */
  async fill(kinds: CoinKind[]): Promise<void> {
    this.stop();
    this.coins.forEach((c) => c.el.remove());
    this.coins = [];
    this.bought = kinds.find((k) => k !== 'USDT') ?? 'ETH';
    // The coins that are not dollars go in last, so they lie on top where they can be seen.
    [...kinds].sort((a, b) => Number(a !== 'USDT') - Number(b !== 'USDT')).forEach((k, i) => this.add(k, HOME.x - 78 + ((i * 0.381966) % 1) * 156, 20 - i * 42, ((i % 3) - 1) * 90));
    if (!moving()) { settle(this.coins, ROOM); this.paint(); return; }
    this.filling = true; this.stage.dataset.lid = 'open';
    this.paint(); this.wake();
    const n = this.run;
    try {
      do await this.wait(n, 200); while (this.filling);
      await this.wait(n, 900);
    } catch (e) { if (!(e instanceof Stopped)) throw e; }
  }

  /** Play one scene from the start; the one playing is dropped. Resolves true when it ran to its end. */
  async play(id: SceneId): Promise<boolean> {
    this.stop();
    if (!moving()) { this.stage.dataset.end = id; return true; }
    const n = ++this.run;
    try { await this[id](n); return true; } catch (e) { if (e instanceof Stopped) return false; throw e; }
  }

  visible(on: boolean): void { this.seen = on; if (on) this.wake(); }
  destroy(): void { this.stop(); this.seen = false; cancelAnimationFrame(this.raf); this.coins.forEach((c) => c.el.remove()); this.coins = []; }

  /* ---------- the scenes ---------- */

  private async trade(n: number) {
    const sell = this.sellNext && this.coins.some((c) => c.kind === this.bought);
    const give = await this.grab(n, sell ? this.bought : 'USDT');
    await this.fly(n, 384, PIPE_Y - HOLD, 700);
    this.mood('yes'); this.stage.dataset.pipe = 'go';
    if (give) { await this.slide(n, give, WORLD + 10, PIPE_Y, 520, true); this.drop(give); this.owed = true; }
    await this.wait(n, 220);
    const got = this.add(sell ? 'USDT' : this.bought, WORLD + 10, PIPE_Y, 0);
    got.held = true; got.fade = 0; this.owed = false;
    await this.slide(n, got, ROOM.right - 8, PIPE_Y, 480, false);
    got.held = false; got.vx = -240; got.vy = -60;
    this.sellNext = !sell;
    await this.fly(n, HOME.x, HOME.y, 700);
    this.calm();
  }

  private async withdraw(n: number) {
    const c = await this.grab(n, 'USDT');
    await this.fly(n, HOME.x, 196, 620);
    for (let k = 0; k < 2; k++) {
      await this.fly(n, HOME.x, 152, 170, rush);
      this.hit('lid');
      await this.fly(n, HOME.x, 190, 260);
    }
    if (c) { c.held = false; c.vx = 60; }
    this.mood('no');
    await this.fly(n, HOME.x, HOME.y + 10, 420);
    await this.wait(n, 900);
    this.calm();
  }

  private async over(n: number) {
    const a = await this.grab(n, 'USDT'), b = this.top('USDT');
    if (b) { b.held = true; await this.slide(n, b, this.at.x + 38, this.at.y + HOLD + 4, 260, false); }
    const carry = () => { if (b) { b.x = this.at.x + 38; b.y = this.at.y + HOLD + 4; } };
    await this.fly(n, 318, PIPE_Y - HOLD, 760, ease, carry);
    for (let k = 0; k < 2; k++) {
      await this.fly(n, 360, PIPE_Y - HOLD, 170, rush, carry);
      this.hit('pipe');
      await this.fly(n, 326, PIPE_Y - HOLD, 260, ease, carry);
    }
    for (const [c, vx] of [[a, -120], [b, -40]] as const) if (c) { c.held = false; c.vx = vx; }
    this.mood('no');
    await this.wait(n, 700);
    await this.fly(n, HOME.x, HOME.y, 620);
    this.calm();
  }

  private async owner(n: number) {
    while (this.filling) await this.wait(n, 100);
    this.stage.dataset.lid = 'open'; this.mood('see');
    void this.fly(n, 130, HOME.y + 6, 520).catch(() => undefined);
    await this.wait(n, 460);
    const c = this.top('USDT');
    if (c) {
      c.held = true;
      await this.slide(n, c, HOME.x, c.y - 60, 420, false);
      await this.slide(n, c, HOME.x, 26, 760, true);
      await this.wait(n, 520);
      // Money goes back in the same way: only the owner's wallet puts it there.
      await this.slide(n, c, HOME.x, 120, 420, false);
      c.held = false; c.vy = 80; c.fade = 1;
    }
    await this.wait(n, 420);
    delete this.stage.dataset.lid;
    await this.fly(n, HOME.x, HOME.y, 560);
    this.calm();
  }

  /* ---------- what the scenes are made of ---------- */

  private async grab(n: number, kind: CoinKind): Promise<Coin | undefined> {
    this.mood('go');
    const c = this.top(kind);
    if (!c) return undefined;
    await this.fly(n, c.x, c.y - HOLD, 640);
    c.held = true;
    this.carried = c;
    return c;
  }
  private carried: Coin | undefined;
  /** A coin has gone out by the pipe and what it bought is not in yet. */
  private owed = false;
  /** The coins are on their way in: those still over the mouth are not drawn. */
  private filling = false;

  /** The coin of a kind that lies highest, near the middle if there is a choice. */
  private top(kind: CoinKind): Coin | undefined {
    return this.coins.filter((c) => c.kind === kind && !c.held && c.y > 150).sort((a, b) => a.y + Math.abs(a.x - HOME.x) * 0.25 - (b.y + Math.abs(b.x - HOME.x) * 0.25))[0];
  }

  private fly(n: number, x: number, y: number, ms: number, how = ease, also?: () => void): Promise<void> {
    const from = { ...this.at };
    return this.tween(n, ms, (p) => {
      const q = how(p);
      this.at = { x: from.x + (x - from.x) * q, y: from.y + (y - from.y) * q };
      const c = this.carried;
      if (c?.held) { c.x = this.at.x; c.y = this.at.y + HOLD; } else this.carried = undefined;
      also?.();
      this.place();
    });
  }
  private slide(n: number, c: Coin, x: number, y: number, ms: number, out: boolean): Promise<void> {
    if (this.carried === c) this.carried = undefined;
    const from = { x: c.x, y: c.y, fade: c.fade };
    return this.tween(n, ms, (p) => { const q = ease(p); c.x = from.x + (x - from.x) * q; c.y = from.y + (y - from.y) * q; c.fade = out ? 1 - Math.max(0, p - 0.7) / 0.3 : Math.min(1, from.fade + p * 2); });
  }
  private wait = (n: number, ms: number) => this.tween(n, ms, () => undefined);
  private tween(n: number, ms: number, step: (p: number) => void): Promise<void> {
    if (n !== this.run) return Promise.reject(new Stopped());
    return new Promise((ok, no) => {
      this.tweens.add({ t0: -1, ms, step, done: () => (n === this.run ? ok() : no(new Stopped())) });
      this.wake();
    });
  }

  private hit(where: 'lid' | 'pipe') {
    // Taking the attribute off and putting it back starts the flash again.
    delete this.stage.dataset.hit; void this.stage.offsetWidth; this.stage.dataset.hit = where;
    this.mood('ouch');
  }
  private mood(m: string) { this.agent.dataset.mood = m; }
  private calm() { this.mood('idle'); delete this.stage.dataset.hit; delete this.stage.dataset.pipe; }

  /** Drop the scene that is playing: carried coins fall back, everything returns to its place. */
  private stop() {
    this.run++;
    const waiting = [...this.tweens];
    this.tweens.clear();
    waiting.forEach((t) => t.done());
    this.carried = undefined;
    for (const c of [...this.coins]) {
      if (!c.held) continue;
      if (c.x > ROOM.right) { this.drop(c); this.add('USDT', HOME.x, 150, 0); continue; }
      c.held = false; c.fade = 1; c.y = Math.max(c.y, 130); c.vx = 0; c.vy = 0;
    }
    if (this.owed) { this.owed = false; this.add('USDT', HOME.x, 150, 0); }
    if (!this.filling) delete this.stage.dataset.lid;
    delete this.stage.dataset.end;
    this.calm();
    if (this.at.x !== HOME.x || this.at.y !== HOME.y) void this.fly(this.run, HOME.x, HOME.y, 300).catch(() => undefined);
  }

  private add(kind: CoinKind, x: number, y: number, vx: number): Coin {
    const el = document.createElement('span');
    el.className = `jc jc-${kind.toLowerCase()}`;
    el.style.width = el.style.height = `${R * 2}px`;
    this.pile.append(el);
    const c: Coin = { kind, el, x, y, vx, vy: 0, r: R, a: ((this.coins.length % 5) - 2) * 0.25, fade: 1 };
    this.coins.push(c);
    return c;
  }
  private drop(c: Coin) { c.el.remove(); this.coins = this.coins.filter((x) => x !== c); }

  private place() { this.agent.style.transform = `translate(${this.at.x.toFixed(1)}px, ${this.at.y.toFixed(1)}px)`; }
  private paint() {
    for (const c of this.coins) {
      c.el.style.transform = `translate(${(c.x - c.r).toFixed(1)}px, ${(c.y - c.r).toFixed(1)}px) rotate(${c.a.toFixed(3)}rad)`;
      const seen = this.filling ? Math.min(1, Math.max(0, (c.y - 24) / 50)) : c.fade;
      c.el.style.opacity = seen >= 1 ? '' : seen.toFixed(2);
    }
  }
  private wake() { this.quiet = 0; if (!this.raf && this.seen) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  private tick = (t: number) => {
    this.raf = 0;
    const dt = Math.min(t - this.last, 50); this.last = t;
    if (!moving() && !atRest(this.coins)) settle(this.coins, ROOM);
    for (const w of [...this.tweens]) {
      if (w.t0 < 0) w.t0 = t;
      const p = Math.min(1, (t - w.t0) / w.ms);
      w.step(p);
      if (p >= 1) { this.tweens.delete(w); w.done(); }
    }
    this.rest = Math.min(this.rest + dt / 1000, 0.05);
    for (; this.rest >= STEP; this.rest -= STEP) fall(this.coins, ROOM);
    // The last coin is in: the lid shuts, whatever scene has started meanwhile.
    if (this.filling && !this.coins.some((c) => c.y < 130)) { this.filling = false; delete this.stage.dataset.lid; }
    this.paint();
    this.quiet = !this.tweens.size && atRest(this.coins) ? this.quiet + 1 : 0;
    if (this.seen && this.quiet < 40) this.raf = requestAnimationFrame(this.tick);
  };
}
