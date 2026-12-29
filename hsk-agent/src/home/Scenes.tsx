// Four things one does in the app, drawn moving, each of them a way in. The shares, the days and the blocks are drawings
// of the thing, not anyone's figures. After Orbit7's (the STELLAR repository, MIT).
import type { ReactNode } from 'react';
import { SHOWCASE_VAULT } from '../routes.ts';
import { CoinLogo, Ico, useSteps } from './kit.tsx';

const HUE: Record<string, string> = { BTC: '#e07f10', ETH: '#4f68dd', HSK: '#6d4ce0', USDT: '#1a8f6d' };
const PARTS = [['BTC', 'ETH'], ['HSK', 'USDT']];
const SHARES = [[35, 25, 10, 30], [20, 15, 10, 55], [45, 20, 15, 20], [25, 35, 20, 20]];
/** A mix as a wall of its parts, whose shares change. */
function Mosaic() {
  const [ref, at] = useSteps<HTMLSpanElement>(SHARES.length, 2400);
  return (
    <span className="sc-mix" ref={ref}>
      {PARTS.map((row, r) => (
        <span key={r} style={{ flexGrow: SHARES[at][r * 2] + SHARES[at][r * 2 + 1] }}>
          {row.map((s, i) => <span key={s} style={{ flexGrow: SHARES[at][r * 2 + i], background: HUE[s] }}><CoinLogo sym={s} size={46} /><b>{SHARES[at][r * 2 + i]}%</b></span>)}
        </span>
      ))}
    </span>
  );
}

/** Five weeks of days, a small buy in each; beside them, what is bought grows. */
function Days() {
  const [ref, at] = useSteps<HTMLSpanElement>(8, 1000, 3);
  const weeks = Math.min(at, 5);
  return (
    <span className="sc-days" ref={ref}>
      <span className="sc-cal">{Array.from({ length: 35 }, (_, i) => { const done = Math.floor(i / 7) < weeks; return <i key={i} className={done ? 'on' : ''}>{done && <span style={{ ['--i' as string]: i % 7 }}><CoinLogo sym="BTC" size={30} /></span>}</i>; })}</span>
      <span className="sc-stack">{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < weeks ? 'on' : ''} style={{ ['--i' as string]: i }} />)}</span>
    </span>
  );
}

const BOLTS = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return [100 + 58 * Math.cos(a), 92 + 58 * Math.sin(a)] as const; });
/** Coins go into a vault, dollars come out of it. */
function Safe() {
  return (
    <span className="va">
      <i className="va-floor" />
      {['BTC', 'ETH', 'HSK'].map((s) => <span className="va-in" key={s}><CoinLogo sym={s} size={64} /></span>)}
      {[0, 1, 2].map((i) => <span className="va-out" key={i}><CoinLogo sym="USDT" size={60} /></span>)}
      <svg className="va-box" viewBox="0 0 200 196">
        <defs>
          <linearGradient id="va-body" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#4d525e" /><stop offset=".5" stopColor="#2b2e36" /><stop offset="1" stopColor="#17191e" /></linearGradient>
          <linearGradient id="va-door" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset=".45" stopColor="#d9dbe0" /><stop offset="1" stopColor="#a5a9b3" /></linearGradient>
          <radialGradient id="va-in" cx=".4" cy=".35"><stop stopColor="#f6f7f9" /><stop offset="1" stopColor="#c0c4cc" /></radialGradient>
        </defs>
        <rect x="30" y="170" width="30" height="18" rx="5" fill="#17191e" /><rect x="140" y="170" width="30" height="18" rx="5" fill="#17191e" />
        <rect x="8" y="6" width="184" height="172" rx="30" fill="url(#va-body)" />
        <rect x="9.5" y="7.5" width="181" height="169" rx="28.5" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="1.5" />
        <circle cx="100" cy="92" r="72" fill="#0f1013" /><circle cx="100" cy="92" r="68" fill="url(#va-door)" />
        <circle cx="100" cy="92" r="47" fill="url(#va-in)" stroke="#8f949f" strokeOpacity=".5" />
        {BOLTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.4" fill="#8d929d" />)}
        <g className="va-wheel">
          {[0, 120, 240].map((a) => <g key={a} transform={`rotate(${a} 100 92)`}><path d="M100 92V58" stroke="#2b2e36" strokeWidth="7" strokeLinecap="round" /><circle cx="100" cy="57" r="7.5" fill="#2b2e36" /></g>)}
          <circle cx="100" cy="92" r="25" fill="none" stroke="#2b2e36" strokeWidth="6" />
          <circle cx="100" cy="92" r="11" className="va-hub" />
        </g>
      </svg>
    </span>
  );
}

const BLOCKS = [1, 2, 3, 3, 4, 5, 6, 7, 7, 7, 6, 5, 4, 3, 3, 2, 1], PATH = [8, 9, 10, 9, 8, 7, 6, 7];
/** A pool as blocks round its price; each trade moves the price a block and leaves a fee. */
function Blocks() {
  const [ref, at] = useSteps<HTMLSpanElement>(PATH.length, 1100);
  const now = PATH[at];
  return (
    <span className="sc-pool" ref={ref}>
      {BLOCKS.map((n, x) => (
        <span key={x} className={x === now ? 'now' : x < now ? 'cash' : ''}>
          {x === now && <em key={at}><CoinLogo sym="USDT" size={34} /></em>}
          {Array.from({ length: n }, (_, i) => <i key={i} />)}
        </span>
      ))}
    </span>
  );
}

function Scene({ href, title, children }: { href: string; title: string; children: ReactNode }) {
  return <a className="fact" href={href}><span className="sc-art" aria-hidden>{children}</span><span className="sc-foot"><b>{title}</b><i aria-hidden><Ico n="arrow" size={18} /></i></span></a>;
}
export default function Scenes() {
  return (
    <div className="h-facts">
      <Scene href="#trade" title="Let Moa AI set the mix"><Mosaic /></Scene>
      <Scene href="#market" title="Buy a little every day"><Days /></Scene>
      <Scene href={`?vault=${SHOWCASE_VAULT}`} title="Withdraw any time"><Safe /></Scene>
      <Scene href="#market" title="Earn fees from trades"><Blocks /></Scene>
    </div>
  );
}
