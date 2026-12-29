// The agents, as a turning row of cards: what each made of the same money over the last year, beside just holding the
// coin. The figures are the app's own (the server's scored list, the same period and rounding as its cards), and losses
// are shown like gains. Three agents a coin, in the app's order.
import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { Equity } from '../AgentCard.tsx';
import { byMerit, periodResult, type Agent } from '../agents.ts';
import { Icon } from '../Icons.tsx';
import { STRINGS } from '../i18n.ts';
import type { Lang } from '../lang.ts';
import { Mark } from '../Mark.tsx';
import { stakeOf, won } from '../vsHold.ts';
import type { HomeCopy } from './copy.ts';
import { scored, useRead } from './live.ts';

const YEAR = 365;
const COINS = ['BTC', 'ETH', 'HSK'];

/** Up to three agents a coin that can be hired and have a year behind them, coins taking turns. */
export function lineUp(all: Agent[]): Agent[] {
  const per = COINS.map((base) => all.filter((a) => a.base === base && a.runnable && a.rule !== 'made' && periodResult(a, YEAR)).sort(byMerit).slice(0, 3));
  return [0, 1, 2].flatMap((i) => per.flatMap((l) => (l[i] ? [l[i]] : [])));
}

export default function Ring({ c, lang }: { c: HomeCopy; lang: Lang }) {
  const all = useRead(scored);
  const list = useMemo(() => (all ? lineUp(all) : []), [all]);
  const [i, setI] = useState(0);
  const from = useRef<number | null>(null);
  const t = STRINGS[lang], n = list.length;
  const turn = (d: number) => setI((x) => (x + d + n) % n);
  if (!n) return <div className="rg-none"><p>{all === undefined ? c.ringWait : c.ringFail}</p></div>;

  const down = (e: PointerEvent) => { from.current = e.clientX; };
  const up = (e: PointerEvent) => {
    const d = from.current === null ? 0 : e.clientX - from.current;
    from.current = null;
    if (Math.abs(d) > 40) turn(d < 0 ? 1 : -1);
  };
  return (
    <div className="rg">
      <div className="rg-row" onPointerDown={down} onPointerUp={up} onPointerCancel={() => { from.current = null; }}>
        {list.map((a, k) => {
          let d = k - i;
          if (d > n / 2) d -= n; else if (d < -n / 2) d += n;
          const r = periodResult(a, YEAR)!, stake = stakeOf(lang), here = d === 0;
          const year = a.equity.filter((p) => p.time >= r.from);
          return (
            <article key={a.id} className={`rg-card${here ? ' on' : ''}`} style={{ ['--d' as string]: d, ['--z' as string]: Math.abs(d), zIndex: 10 - Math.abs(d) }} aria-hidden={!here} data-far={Math.abs(d) > 2 || undefined} onClick={here ? undefined : () => setI(k)}>
              <header><span className="rg-mark"><Mark rule={a.rule} base={a.base} /></span><div><b>{t.agNick[a.rule]}</b><small>{a.base}</small></div></header>
              <p>{t.agPlain[a.rule] ?? t.agLine[a.rule]}</p>
              <Equity pts={year} up={r.total > 0.0005} wide />
              <dl>
                <div><dt>{c.ringThen(won(lang, stake))}</dt><dd>{won(lang, stake * (1 + r.total))}</dd></div>
                <div className="hold"><dt>{c.ringHold}</dt><dd>{won(lang, stake * (1 + r.hold))}</dd></div>
              </dl>
              <a href={`#trade?agent=${encodeURIComponent(a.id)}`} tabIndex={here ? 0 : -1} draggable={false}>{c.ringOpen}<Icon name="chevron" size={15} /></a>
            </article>
          );
        })}
      </div>
      <div className="rg-turn">
        <button type="button" onClick={() => turn(-1)} aria-label={c.prev}><Icon name="chevron" size={20} /></button>
        <span aria-live="polite">{t.agNick[list[i].rule]} · {list[i].base}</span>
        <button type="button" onClick={() => turn(1)} aria-label={c.next}><Icon name="chevron" size={20} /></button>
      </div>
      <p className="h-fine">{c.ringNote}</p>
    </div>
  );
}
