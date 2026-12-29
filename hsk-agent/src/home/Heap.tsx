// The page's last picture: the agents' marks and the coins fall in and lie in a heap, and a mouse pushes them about.
import { useEffect, useRef } from 'react';
import type { RuleId } from '../agents.ts';
import { Mark } from '../Mark.tsx';
import { STEP, atRest, fall, settle, type Ball, type Room } from './heap.ts';
import { moving } from './still.ts';

const THINGS: [RuleId | 'BTC' | 'ETH' | 'HSK' | 'USDT' | 'moa', number][] = [
  ['daily', 104], ['BTC', 118], ['tsmom', 96], ['moa', 150], ['trend200', 100], ['ETH', 92], ['golden', 108], ['HSK', 98], ['break', 88],
  ['rsi', 102], ['USDT', 80], ['aiPilot', 112], ['smart', 84], ['BTC', 72], ['rsiDca', 94], ['HSK', 70], ['spread', 86], ['ETH', 76],
];

export default function Heap() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, items = [...el.children] as HTMLElement[];
    let raf = 0, seen = false, quiet = 0, last = 0, rest = 0;
    const room: Room = { left: 0, right: el.clientWidth, floor: el.clientHeight, corner: 28 };
    const k = room.right < 700 ? 0.6 : 1;
    const all: Ball[] = THINGS.map(([, d], i) => ({ r: (d * k) / 2, x: room.right * (0.08 + 0.84 * ((i * 0.381966) % 1)), y: -80 - i * 74 * k, vx: ((i % 3) - 1) * 40, vy: 0, a: ((i % 5) - 2) * 0.3 }));
    let push: { x: number; y: number; r: number } | null = null;
    const paint = () => all.forEach((b, i) => { const s = items[i].style; s.width = s.height = `${b.r * 2}px`; s.transform = `translate(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px) rotate(${b.a.toFixed(3)}rad)`; });
    const tick = (t: number) => {
      raf = 0;
      if (!moving()) { settle(all, room); paint(); return; }
      rest = Math.min(rest + Math.min(t - last, 50) / 1000, 0.05); last = t;
      for (; rest >= STEP; rest -= STEP) fall(all, room, push);
      paint();
      quiet = !push && atRest(all) ? quiet + 1 : 0;
      if (seen && quiet < 40) raf = requestAnimationFrame(tick);
    };
    const wake = () => { quiet = 0; if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { threshold: 0.2 });
    io.observe(el);
    const ro = new ResizeObserver(() => { if (el.clientWidth === room.right && el.clientHeight === room.floor) return; room.right = el.clientWidth; room.floor = el.clientHeight; wake(); });
    ro.observe(el);
    const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const at = el.getBoundingClientRect(); push = { x: e.clientX - at.left, y: e.clientY - at.top, r: 34 }; wake(); };
    const leave = () => { push = null; };
    const host = el.parentElement!;
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave);
    paint();
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); };
  }, []);
  return (
    <div className="hp" ref={box} aria-hidden>
      {THINGS.map(([x], i) => <span key={i}>{x === 'moa' ? <span className="orb" /> : /^[A-Z]+$/.test(x) ? <span className={`jc jc-${x.toLowerCase()} still`} /> : <span className="hp-mark"><Mark rule={x as RuleId} /></span>}</span>)}
    </div>
  );
}
