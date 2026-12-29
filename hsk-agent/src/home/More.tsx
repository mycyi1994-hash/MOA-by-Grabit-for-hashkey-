// What else the app does, as tiles with a picture each. Moa AI's record and the price gaps are read; the chat is an
// example of a sentence the builder takes, and the liquidity bars are a drawing.
import { Icon } from '../Icons.tsx';
import type { Quote } from '../market.ts';
import type { Lang } from '../lang.ts';
import type { HomeCopy } from './copy.ts';
import { Agent } from './Vault.tsx';
import { CoinDot } from './CoinDot.tsx';
import { aiRecord, pct, useRead } from './live.ts';

const BARS = [18, 30, 46, 66, 88, 100, 84, 62, 42, 28, 16];

export default function More({ c, lang, prices }: { c: HomeCopy; lang: Lang; prices: Quote[] }) {
  const feed = useRead(aiRecord);
  const gaps = prices.filter((q) => q.gap !== undefined);
  const widest = Math.max(0.002, ...gaps.map((q) => Math.abs(q.gap!)));
  const rec = feed?.paper && feed.paper.equity.length > 1 ? feed.paper : null;
  const day = (ms: number) => new Date(ms).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'short', day: 'numeric' });
  return (
    <div className="mr">
      <a className="mr-tile ai" href="#trade">
        <div className="mr-say"><h3>{c.ai.t}</h3><p>{c.ai.p}</p></div>
        {rec ? (
          <figure>
            <Lines moa={rec.equity} hold={rec.bench} />
            <figcaption>
              <span className="moa"><i />{c.ai.moa}<b>{pct(rec.total)}</b></span>
              <span className="hold"><i />{c.ai.hold('BTC')}<b>{pct(rec.hold)}</b></span>
              <small>{c.ai.tag} · {day(rec.since)} – {day(rec.to)}</small>
            </figcaption>
          </figure>
        ) : <p className="mr-none">{feed === undefined ? '' : c.ai.none}</p>}
      </a>
      <a className="mr-tile say" href="#build">
        <h3>{c.say.t}</h3>
        <div className="mr-chat" aria-hidden><span className="me">{c.say.ask}</span><span className="moa"><Agent />{c.say.answer}</span></div>
        <span className="mr-go">{c.say.go}<Icon name="chevron" size={15} /></span>
      </a>
      <a className="mr-tile gap" href="#trade">
        <h3>{c.gap.t}</h3><p>{c.gap.p}</p>
        {gaps.length ? (
          <ul>{gaps.map((q) => (
            <li key={q.asset}><CoinDot base={q.asset} /><span className="mr-bar" aria-hidden><i className={q.gap! >= 0 ? 'up' : 'down'} style={{ width: `${(Math.abs(q.gap!) / widest) * 50}%` }} /></span><b>{(q.gap! >= 0 ? c.gap.higher : c.gap.lower)(`${Math.abs(q.gap! * 100).toFixed(2)}%`)}</b></li>
          ))}</ul>
        ) : <p className="mr-none">{prices.length ? c.gap.none : ''}</p>}
      </a>
      <a className="mr-tile lp" href="#market">
        <div className="mr-hist" aria-hidden>{BARS.map((h, i) => <i key={i} style={{ height: `${h}%`, ['--i' as string]: i }} />)}</div>
        <h3>{c.lp.t}</h3><p>{c.lp.p}</p>
      </a>
      <a className="mr-tile share" href="#build">
        <div className="mr-orbit" aria-hidden><span className="orb" /><i /><i /><i /></div>
        <h3>{c.share.t}</h3><p>{c.share.p}</p>
      </a>
    </div>
  );
}

/** Two lines on one scale: Moa AI's paper money and the coin held. Both are named, with their figures, under the picture. */
function Lines({ moa, hold }: { moa: { time: number; value: number }[]; hold: { time: number; value: number }[] }) {
  const W = 520, H = 170, all = [...moa, ...hold];
  const t0 = Math.min(...all.map((p) => p.time)), t1 = Math.max(...all.map((p) => p.time));
  const lo = Math.min(...all.map((p) => p.value)), hi = Math.max(...all.map((p) => p.value));
  const d = (l: typeof moa) => l.map((p, i) => `${i ? 'L' : 'M'}${(((p.time - t0) / (t1 - t0 || 1)) * W).toFixed(1)},${(8 + (1 - (p.value - lo) / (hi - lo || 1)) * (H - 16)).toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      <path className="hold" d={d(hold)} vectorEffect="non-scaling-stroke" /><path className="moa" d={d(moa)} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
