// The agents as cards in a ring: it turns by itself, and by hand. Each card's line and amounts are the server's scored
// list, a year of past prices after costs; a card without a result has its name only.
import { useEffect, useRef } from 'react';
import type { Agent } from '../agents.ts';
import { AgentLogo, CoinLogo, Ico, useInView } from './kit.tsx';
import { scored, useRead } from './live.ts';
import { COINS, ROSTER, STAKE, outcomeOf, whole, type Outcome } from './roster.ts';
import { moving } from './still.ts';

/** Fourteen cards, all different: seven agents and three coins, each taking turns. */
const CARDS = Array.from({ length: 14 }, (_, i) => ({ ...ROSTER[i % ROSTER.length], coin: COINS[i % COINS.length].sym }));
const TURN = -9;

export default function Ring() {
  const all = useRead(scored);
  const spin = useRef<HTMLDivElement>(null);
  const [box, seen] = useInView<HTMLDivElement>(0.15);
  const at = useRef({ a: 0, v: TURN, hold: false, x: 0, moved: 0 });
  const n = CARDS.length, step = 360 / n, far = Math.round(132 / Math.tan(Math.PI / n)) + 10;
  useEffect(() => {
    if (!seen) return;
    let frame = 0, last = performance.now();
    const tick = (t: number) => {
      const s = at.current, dt = Math.min(t - last, 50) / 1000;
      last = t;
      if (!s.hold && moving()) { s.a += s.v * dt; s.v += (TURN - s.v) * Math.min(1, dt * 1.6); }
      if (spin.current) spin.current.style.transform = `translateZ(${-far}px) rotateX(-5deg) rotateY(${s.a.toFixed(2)}deg)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, far]);
  const down = (e: React.PointerEvent) => { Object.assign(at.current, { hold: true, x: e.clientX, moved: 0, v: 0 }); };
  const move = (e: React.PointerEvent) => {
    const s = at.current;
    if (!s.hold) return;
    const d = e.clientX - s.x;
    s.x = e.clientX; s.moved += Math.abs(d); s.a += d * 0.22; s.v = Math.max(-240, Math.min(240, d * 13));
    if (s.moved > 8) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const up = () => { at.current.hold = false; };
  return (<>
    <div className="ring" ref={box} data-state={all ? 'live' : all === null ? 'none' : 'busy'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}
      onClickCapture={(e) => { if (at.current.moved > 8) { e.preventDefault(); e.stopPropagation(); } }}>
      <div ref={spin}>
        {CARDS.map((c, i) => {
          const got = outcomeOf(all, c.rule, c.coin);
          return (
            <a key={i} href={got ? `#trade?agent=${encodeURIComponent(got.agent.id)}` : '#market'} draggable={false} aria-label={`${c.name}, ${c.coin}${got ? `: ${whole(STAKE)} became ${whole(got.made)}` : ''}`}
              style={{ transform: `rotateY(${i * step}deg) translateZ(${far}px)` }} onFocus={() => { at.current.a = -i * step; at.current.v = 0; }}>
              <Card c={c} got={got} />
            </a>
          );
        })}
      </div>
    </div>
    <p className="fine">{all === null ? 'Results could not be loaded right now.' : `${whole(STAKE)} over the last year, after costs. Past prices, not a promise.`}</p>
  </>);
}

function Card({ c, got }: { c: (typeof CARDS)[number]; got?: Outcome }) {
  return (
    <span className="ac">
      <span className="ac-top"><b>{c.name}</b><CoinLogo sym={c.coin} size={26} /></span>
      <span className="ac-win" style={{ background: c.color }}>
        <AgentLogo rule={c.rule} size={76} />
        {got && <Line agent={got.agent} />}
        {got && <span className="ac-sum"><small>{whole(STAKE)}<Ico n="arrow" size={13} w={2.6} /></small><b>{whole(got.made)}</b><em>Holding {whole(got.held)}</em></span>}
      </span>
      <span className="ac-shine" />
    </span>
  );
}

/** The year's line, over a wash of itself. */
function Line({ agent }: { agent: Agent }) {
  const end = agent.equity[agent.equity.length - 1].time, year = agent.equity.filter((p) => p.time >= end - 365 * 86_400);
  const each = Math.max(1, Math.floor(year.length / 60)), pts = year.filter((_, i) => i % each === 0 || i === year.length - 1).map((p) => p.value);
  const lo = Math.min(...pts), hi = Math.max(...pts);
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${((i / (pts.length - 1)) * 200).toFixed(1)},${(6 + (1 - (v - lo) / (hi - lo || 1)) * 68).toFixed(1)}`).join('');
  return <svg className="ac-line" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden><path className="wash" d={`${d}V90H0Z`} /><path className="line" d={d} vectorEffect="non-scaling-stroke" /></svg>;
}
