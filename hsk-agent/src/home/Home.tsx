// The home page, built on Orbit7's (the STELLAR repository, MIT): the agents and what they made; an attempt on the money
// refused right under it; how it works; the rules in the contract; what one does in the app; questions. English only. The
// app itself is one press away (#trade, #market …, src/Root.tsx). The first screen loads first, the rest as it is neared.
import { lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import '@fontsource-variable/manrope';
import { AgentLogo, CoinLogo, Ico, Words, useInView } from './kit.tsx';
import { EXPLORER, FACTORY_CODE, REPO } from './links.ts';
import { dollars, pct, priceText, trades, usePrices, useRead, useSeen } from './live.ts';
import { LIMITS } from './roster.ts';
import { Pile } from './Pile.tsx';
import { ROSTER } from './roster.ts';
import { moving, setStill, systemStill, useMoving } from './still.ts';
import Tank from './Tank.tsx';
import './home.css';

const Attack = lazy(() => import('./Attack.tsx'));
const HowArt = lazy(() => import('./HowArt.tsx'));
const Rule = lazy(() => import('./Rule.tsx'));
const Scenes = lazy(() => import('./Scenes.tsx'));
const Ring = lazy(() => import('./Ring.tsx'));

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: moving() ? 'smooth' : 'auto', block: 'start' });

export default function Home() {
  useEffect(() => {
    const root = document.documentElement, was = { lang: root.lang, title: document.title };
    root.lang = 'en';
    document.title = 'Moa: AI trading agents that cannot take your money';
    return () => { root.lang = was.lang; document.title = was.title; };
  }, []);
  return (
    <div className="home">
      <div className="home-bg" aria-hidden />
      <Orbits />
      <div className="home-rails" aria-hidden />
      <header className="home-top">
        <a className="h-brand" href="./" aria-label="Moa home" onClick={(e) => { e.preventDefault(); scrollTo({ top: 0, behavior: moving() ? 'smooth' : 'auto' }); }}><span className="orb" aria-hidden /><span>Moa</span></a>
        <nav aria-label="Page">
          <button type="button" onClick={() => go('security')}>Security</button>
          <button type="button" onClick={() => go('how')}>How it works</button>
          <button type="button" onClick={() => go('agents')}>Agents</button>
        </nav>
        <a className="home-cta sm" href="#trade">Launch App <Ico n="arrow" size={14} /></a>
      </header>

      <main>
        <section className="h-hero">
          <div className="hero-copy">
            <h1><span>Let AI trade.</span> <span>Only you withdraw.</span></h1>
            <p className="hero-sub">Agents buy and sell inside the limits you set. Your own vault on HSK Chain enforces them.</p>
            <div className="hero-actions">
              <a className="home-cta" href="#market">Launch App <Ico n="arrow" /></a>
              <button type="button" className="home-ghost" onClick={() => go('security')}>Try to take the money</button>
            </div>
          </div>
          <div className="hero-card-wrap"><Tank /></div>
        </section>

        <Strip />

        <section className="home-sec mid-sec" id="security">
          <Words>A withdrawal, refused</Words>
          <Later h={580}><Attack /></Later>
        </section>

        <How />

        <section className="home-sec use-sec" id="contract">
          <div>
            <Words>The rules are in the contract</Words>
            <a className="home-ghost" href={FACTORY_CODE} target="_blank" rel="noreferrer">Read the code <Ico n="out" size={14} /></a>
          </div>
          <Later h={290}><Rule /></Later>
        </section>

        <section className="home-sec app-sec">
          <Words>One vault, four ways to use it</Words>
          <Later h={780}><Scenes /></Later>
        </section>

        <section className="home-sec ring-sec" id="agents">
          <Words>Pick an agent</Words>
          <Later h={520}><Ring /></Later>
        </section>

        <Faq />

        <section className="home-end">
          <div><Words>Start small</Words><a className="home-cta" href="#market">Launch App <Ico n="arrow" /></a></div>
          <Pile sizes={HEAP.map(([, d]) => d)}>{HEAP.map(([s, d], i) => <span key={i}>{s === 'moa' ? <span className="orb" /> : typeof s === 'number' ? <AgentLogo rule={ROSTER[s].rule} size={d} full /> : <CoinLogo sym={s} size={d} />}</span>)}</Pile>
        </section>
      </main>

      <footer className="home-foot">
        <span><span className="orb" aria-hidden /> Moa · HSK Chain mainnet · unaudited</span>
        <nav aria-label="Links">
          <a href="?trust">Fees and risks</a>
          <a href="?vault">Vaults</a>
          <a href={FACTORY_CODE} target="_blank" rel="noreferrer">Contract</a>
          <a href={REPO} target="_blank" rel="noreferrer">GitHub</a>
        </nav>
        <Motion />
      </footer>
      <div className="foot-word" aria-hidden><span>Moa</span></div>
    </div>
  );
}

/** What falls in at the end of the page: the coins, the agents (by their place in the roster) and Moa. */
const HEAP: [string | number, number][] = [[0, 112], ['moa', 150], ['ETH', 104], ['BTC', 118], [1, 96], [5, 108], ['HSK', 100], [2, 92], ['USDT', 110], [3, 102], ['BTC', 88], [6, 98], ['ETH', 74], [4, 78], ['HSK', 82], [0, 72]];

/** A part whose code loads when the page is near it; the room it will take is kept. */
function Later({ h, children }: { h: number; children: ReactNode }) {
  const [ref, near] = useSeen<HTMLDivElement>(0, '700px');
  const room = <div style={{ minHeight: h }} aria-busy="true" />;
  return near ? <Suspense fallback={room}>{children}</Suspense> : <div ref={ref}>{room}</div>;
}

const ring = (rx: number, ry: number) => `M${-rx},0A${rx},${ry} 0 1 1 ${rx},0A${rx},${ry} 0 1 1 ${-rx},0`;
/** Seven orbits behind the first screen, one an agent, with lights in its colour running along it. Decoration. */
function Orbits() {
  const rings = ROSTER.map((r, i) => ({ ...r, i, rx: 330 + i * 82, ry: (330 + i * 82) * 0.52, dur: 26 + i * 7 }));
  return (
    <div className="of" aria-hidden>
      <div className="of-sys">
        <svg>{rings.map((r) => <path key={r.rule} d={ring(r.rx, r.ry)} pathLength={1} style={{ animationDelay: `${r.i * 0.1}s` }} />)}</svg>
        {rings.map((r) => [0, 1, 2].map((k) => <i key={r.rule + k} className="of-light" style={{ offsetPath: `path("${ring(r.rx, r.ry)}")`, color: r.color, animationDuration: `${r.dur}s`, animationDelay: `${-(r.dur * (k / 3 + r.i * 0.137)).toFixed(2)}s` } as CSSProperties} />))}
      </div>
    </div>
  );
}

/** Prices on HSKSwap now and the vault's latest trades, passing by. The second copy only makes the loop seamless. */
function Strip() {
  const prices = usePrices(), done = useRead(trades);
  const items: ReactNode[] = [
    ...prices.filter((q) => q.pool !== undefined).map((q) => <a key={q.asset} href="#trade"><CoinLogo sym={q.asset} size={46} /><span>{q.asset}</span><b>{priceText(q.pool!)}</b>{q.exchangeChange24h !== undefined && <em className={q.exchangeChange24h < 0 ? 'down' : 'up'}>{pct(q.exchangeChange24h / 100)}</em>}<Good /></a>),
    ...(done ?? []).slice(0, 3).map((x) => { const s = x.symbol.replace(/^W/, ''); return <a key={x.tx} href={`${EXPLORER}/tx/${x.tx}`} target="_blank" rel="noreferrer"><CoinLogo sym={s} size={46} /><span>{x.side === 'buy' ? 'Bought' : 'Sold'} {s}</span><b>{dollars(Math.round(x.usdt * 100) / 100)}</b><Ico n="out" size={17} /></a>; }),
  ];
  // Few items would leave a hole in the loop on a wide screen.
  const belt = items.length ? Array.from({ length: Math.ceil(9 / items.length) }, (_, k) => <div key={k} style={{ display: 'contents' }} {...(k ? { inert: true, 'aria-hidden': true } : {})}>{items}</div>) : null;
  return (
    <section className="hs-strip" aria-label="Prices now and the vault’s latest trades" data-n={items.length}>
      {belt && <div><div>{belt}</div><div aria-hidden inert>{belt}</div></div>}
    </section>
  );
}
const Good = () => <i className="rc-ok" aria-hidden><Ico n="check" size={15} w={3.4} /></i>;

const STEPS = [
  { title: 'Log in with a wallet', body: 'You get a vault of your own. Moa pays the gas to open it.' },
  { title: 'Set your limits', body: `A new vault allows $${LIMITS.trade} a trade and $${LIMITS.day} a day. You can set it lower.` },
  { title: 'Stop any time', body: 'Every trade comes with its reason. Pause it, or withdraw, whenever you like.' },
];
const STEP_MS = 5200;
/** The steps advance by themselves once while they are on screen, then rest; a press picks one and ends that. */
function How() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(moving);
  const [ref, seen] = useInView<HTMLElement>(0.35);
  useEffect(() => {
    if (!auto || !seen) return;
    const id = setTimeout(() => (step < STEPS.length - 1 ? setStep(step + 1) : setAuto(false)), STEP_MS);
    return () => clearTimeout(id);
  }, [auto, seen, step]);
  return (
    <section className="home-sec how-sec" id="how" ref={ref}>
      <div>
        <Words>How it works</Words>
        <ol className="steps">
          {STEPS.map((c, i) => (
            <li key={c.title} className={i === step ? 'on' : i < step ? 'done' : ''}>
              <button type="button" onClick={() => { setAuto(false); setStep(i); }} aria-current={i === step ? 'step' : undefined}>
                <i>{String(i + 1).padStart(2, '0')}</i><span><b>{c.title}</b>{i === step && <em>{c.body}</em>}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="stage"><Suspense fallback={<div style={{ aspectRatio: '560 / 380' }} />}><HowArt step={step} /></Suspense></div>
    </section>
  );
}

const FAQ: [string, string][] = [
  ['Can I lose money?', 'Yes. If a coin the agent bought falls, you lose. The vault stops theft and trades over your limits. It does not stop losses.'],
  ['Can Moa take my money?', 'No. Only the vault’s owner can withdraw, and only to the owner’s wallet. The contract is public, and you can test it above.'],
  ['What does it cost?', 'Moa charges nothing today. HSKSwap takes 0.3% of every trade. The maker of a shared agent may ask up to 1%.'],
  ['Do I need a wallet?', 'Not to look around. The whole app works as a demo that sends nothing.'],
  ['Can I stop at any time?', 'Yes. Pause, and it makes no new trades. You can withdraw to your wallet right away, and you pay the gas for that.'],
  ['Is it audited?', 'Not yet. It has tests and automated checks, but no outside audit. Put in only what you can afford to lose.'],
];
function Faq() {
  const [open, setOpen] = useState(-1);
  return (
    <section className="home-sec faq-sec" id="faq">
      <div><Words>Questions</Words></div>
      <div className="faq-list">
        {FAQ.map(([q, a], i) => (
          <div key={q} className={`faq-item${open === i ? ' on' : ''}`}>
            <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} aria-controls={`faq-a${i}`}><span>{q}</span><i><Ico n={open === i ? 'minus' : 'plus'} size={15} /></i></button>
            <p id={`faq-a${i}`} hidden={open !== i}>{a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Motion() {
  const on = useMoving();
  if (systemStill()) return null;
  const say = on ? 'Pause motion' : 'Play motion';
  return <button type="button" className="motion-toggle" aria-label={say} title={say} onClick={() => setStill(on)}><Ico n={on ? 'pause' : 'play'} size={14} /></button>;
}
