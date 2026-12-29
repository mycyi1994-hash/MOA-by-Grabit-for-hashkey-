// The first screen's picture: seven agents side by side in a glass, each as deep as what it made of $1,000 over the last
// year, for one coin and then the next. The figures are the server's scored list, losses included; until all
// seven are there they stand in equal depths with no figure.
import { useEffect, useState } from 'react';
import { Glass } from './Glass.tsx';
import { AgentLogo, useInView } from './kit.tsx';
import { pct, scored, useNarrow, useRead } from './live.ts';
import { COINS, ROSTER, STAKE, outcomeOf, whole } from './roster.ts';
import { moving } from './still.ts';

/** How long a coin stands before the next, and how much the glass moves meanwhile. */
const STAY = 6400, ALIVE = 0.65;

export default function Tank() {
  const all = useRead(scored);
  const [at, setAt] = useState(0);
  // It turns by itself while it is looked at; a pointer or the focus on it holds it, a pick ends it.
  const [auto, setAuto] = useState(true), [held, setHeld] = useState(false);
  const [box, seen] = useInView<HTMLElement>(0.3);
  const narrow = useNarrow('(max-width: 600px)');
  useEffect(() => {
    if (!auto || held || !seen) return;
    const t = setInterval(() => { if (moving()) setAt((i) => (i + 1) % COINS.length); }, STAY);
    return () => clearInterval(t);
  }, [auto, held, seen]);
  const coin = COINS[at];
  // One amount among seven names compares nothing, so a coin's amounts are shown when all seven are there.
  const found = ROSTER.map((r) => ({ ...r, got: outcomeOf(all, r.rule, coin.sym) })), full = found.every((r) => r.got);
  const rows = full ? found : found.map((r) => ({ ...r, got: undefined }));
  const hold = rows.find((r) => r.got && r.got.agent.kind === 'position')?.got?.held;
  return (
    <section className="hi" aria-label="Agents" data-state={full ? 'live' : all === null ? 'none' : 'busy'} ref={box} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="hi-glass">
        <Glass alive={ALIVE} label={`What seven agents made of ${whole(STAKE)} on ${coin.name}`}
          fit={narrow ? { x: 88, mark: 46, floor: 30, f: 22, air: 24 } : { x: 170, mark: 58, floor: 34, f: 32, air: 30 }}
          layers={rows.map((r) => ({ id: r.rule, share: r.got ? Math.max(1, r.got.made) : STAKE, color: r.color, mark: <AgentLogo rule={r.rule} size={58} />, name: <b>{r.name}</b>, end: r.got && <span className="gl-end">{whole(r.got.made)}</span>, label: r.got ? `${r.name}: ${whole(r.got.made)}` : r.name }))} />
        <a className="hi-go" href="#market" aria-label="Open the agent market" />
      </div>
      <div className="hi-pick" role="group" aria-label="Coin">
        {COINS.map((c, i) => {
          const h = outcomeOf(all, 'basket', c.sym)?.held, chg = h === undefined ? null : h / STAKE - 1;
          return <button key={c.sym} type="button" aria-pressed={i === at} className={i === at ? 'on' : ''} onClick={() => { setAuto(false); setAt(i); }}>{c.name}<span className={chg !== null && chg < 0 ? 'down' : 'up'}>{chg === null ? '' : pct(chg, 0)}</span></button>;
        })}
      </div>
      <p className="hi-say">{all === null ? 'Results could not be loaded right now.' : !full ? 'Results are being worked out.' : <>What {whole(STAKE)} became in a year with each agent{hold === undefined ? '' : <>. Just holding {coin.name}: <b>{whole(hold)}</b></>}</>}</p>
    </section>
  );
}
