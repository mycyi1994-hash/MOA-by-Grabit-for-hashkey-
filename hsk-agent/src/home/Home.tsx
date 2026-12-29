// The home page: money only its owner can take out, shown on a real vault; the same thing tried for real right after;
// how to start; the agents and what they made; what else there is; questions. The app itself is one press away
// (#trade, #market …, src/Root.tsx). First the picture and the words load, the rest as it is scrolled to.
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Icon } from '../Icons.tsx';
import { initialLang, saveLang, type Lang } from '../lang.ts';
import { COPY, type HomeCopy } from './copy.ts';
import { CoinDot } from './CoinDot.tsx';
import { FACTORY_CODE, EXPLORER, REPO } from './links.ts';
import { dollars, pct, priceText, trades, usePrices, useRead, useSeen } from './live.ts';
import { Rise } from './Rise.tsx';
import { moving, setStill, systemStill, useMoving } from './still.ts';
import { SHOWCASE_VAULT } from '../routes.ts';
import Vault from './Vault.tsx';
import type { Quote } from '../market.ts';
import './home.css';

const Probe = lazy(() => import('./Probe.tsx'));
const Steps = lazy(() => import('./Steps.tsx'));
const Ring = lazy(() => import('./Ring.tsx'));
const More = lazy(() => import('./More.tsx'));
const Heap = lazy(() => import('./Heap.tsx'));

/**
 * Go to a part of the page. The parts on the way load as they are passed and may take more room than was kept for them,
 * which would leave the scroll short of its goal: when it comes to rest elsewhere, it goes on, until the reader scrolls.
 */
let stopGoing = () => {};
function go(id: string) {
  stopGoing();
  const el = document.getElementById(id);
  if (!el) return;
  const to = () => el.scrollIntoView({ behavior: moving() ? 'smooth' : 'auto', block: 'start' });
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const until = Date.now() + 8000;
  let last = NaN, still = 0;
  const timer = setInterval(() => {
    if (!el.isConnected || Date.now() > until) { stopGoing(); return; }
    if (scrollY !== last) { last = scrollY; still = 0; return; }
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    if (Math.abs(el.getBoundingClientRect().top - margin) > 4 && !atEnd) { still = 0; last = NaN; to(); } else if (++still >= 6) stopGoing();
  }, 120);
  const own = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  stopGoing = () => { clearInterval(timer); for (const e of own) removeEventListener(e, stopGoing); stopGoing = () => {}; };
  for (const e of own) addEventListener(e, stopGoing, { passive: true });
  to();
}

export default function Home() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const c = COPY[lang];
  const prices = usePrices();
  useEffect(() => {
    document.documentElement.lang = lang;
    const was = document.title;
    document.title = c.title;
    return () => { document.title = was; };
  }, [lang, c]);
  const flip = () => { const l = lang === 'ko' ? 'en' : 'ko'; setLang(l); saveLang(l); };
  return (
    <div className="home">
      <div className="h-ground" aria-hidden />
      <Orbits />
      <Top c={c} onLang={flip} />
      <main>
        <section className="h-hero">
          <div className="h-copy">
            <h1>{c.h1[0]}<br />{c.h1[1]}</h1>
            <p>{c.sub}</p>
            <div className="h-act">
              <a className="h-cta" href="#market">{c.pick}<Icon name="chevron" size={17} /></a>
              <button type="button" className="h-ghost" onClick={() => go('probe')}>{c.tryIt}</button>
            </div>
            <small className="h-note"><Icon name="info" size={16} />{c.note}</small>
          </div>
          <Vault c={c} />
        </section>

        <Strip c={c} lang={lang} prices={prices} />

        <section className="h-sec h-two" id="probe">
          <div className="h-side">
            <Rise key={lang}>{c.probeH}</Rise>
            <p>{c.probeP}</p>
            <a className="h-ghost" href={`?vault=${SHOWCASE_VAULT}`}>{c.probeOpen}<Icon name="chevron" size={15} /></a>
          </div>
          <Later h={470}><Probe key={lang} c={c} lang={lang} /></Later>
        </section>

        <div id="how"><Later h={620}><Steps key={lang} c={c} lang={lang} /></Later></div>

        <section className="h-sec" id="agents">
          <div className="h-mid"><Rise key={lang}>{c.ringH}</Rise><p>{c.ringP}</p></div>
          <Later h={560}><Ring c={c} lang={lang} /></Later>
        </section>

        <section className="h-sec">
          <div className="h-mid"><Rise key={lang}>{c.moreH}</Rise></div>
          <Later h={640}><More c={c} lang={lang} prices={prices} /></Later>
        </section>

        <Faq c={c} lang={lang} />

        <section className="h-end">
          <div><Rise key={lang}>{c.endH}</Rise><p>{c.endP}</p><a className="h-cta" href="#market">{c.pick}<Icon name="chevron" size={17} /></a></div>
          <Later h={0}><Heap /></Later>
        </section>
      </main>
      <Foot c={c} onLang={flip} />
    </div>
  );
}

/** A part whose code loads when the page is near it; the space it will take is kept, and a part that fails to load leaves the rest standing. */
function Later({ h, children }: { h: number; children: ReactNode }) {
  const [ref, near] = useSeen<HTMLDivElement>(0, '700px');
  const room = <div style={{ minHeight: `${h / 14}rem` }} aria-busy="true" />;
  return near ? <Suspense fallback={room}>{children}</Suspense> : <div ref={ref}>{room}</div>;
}

function Top({ c, onLang }: { c: HomeCopy; onLang: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [open]);
  const links = ([['probe', c.nav.probe], ['how', c.nav.how], ['agents', c.nav.agents], ['faq', c.nav.faq]] as const).map(([id, label]) => <button type="button" key={id} onClick={() => { setOpen(false); go(id); }}>{label}</button>);
  return (
    <header className="h-top">
      <a className="h-brand" href="./" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: moving() ? 'smooth' : 'auto' }); }}><span className="orb" aria-hidden />moa</a>
      <nav aria-label={c.nav.page}>{links}</nav>
      <button type="button" className="h-lang" onClick={onLang}>{c.nav.lang}</button>
      <a className="h-cta dark" href="#trade">{c.nav.app}</a>
      <button type="button" className="h-burger" aria-label={c.nav.menu} aria-expanded={open} aria-controls="h-menu" onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} size={20} /></button>
      {open && <div className="h-menu" id="h-menu">{links}<button type="button" onClick={() => { setOpen(false); onLang(); }}><Icon name="globe" size={17} />{c.nav.lang}</button></div>}
    </header>
  );
}

/** Rings behind the first screen, with a light in each of Moa's colours going round. Decoration. */
function Orbits() {
  const ring = (rx: number, ry: number) => `M${-rx},0A${rx},${ry} 0 1 1 ${rx},0A${rx},${ry} 0 1 1 ${-rx},0`;
  return (
    <div className="h-orbits" aria-hidden>
      <svg viewBox="-900 -500 1800 1000">
        {[360, 470, 590, 720].map((rx, i) => <path key={rx} d={ring(rx, rx * 0.5)} pathLength={1000} className={`o${i}`} />)}
        {[360, 470, 590, 720].map((rx, i) => <circle key={rx} r={5} className={`o${i}`} style={{ offsetPath: `path("${ring(rx, rx * 0.5)}")` }} />)}
      </svg>
    </div>
  );
}

/** Prices now and the vault's latest trades, going by. The second copy only makes the loop seamless. */
function Strip({ c, lang, prices }: { c: HomeCopy; lang: Lang; prices: Quote[] }) {
  const done = useRead(trades);
  const day = (ms: number) => new Date(ms).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'numeric', day: 'numeric' });
  const items: ReactNode[] = [
    ...prices.filter((q) => q.pool !== undefined).map((q) => (
      <span className="sp" key={q.asset}><CoinDot base={q.asset} /><b>{q.asset}</b>{priceText(q.pool!)}<small>{c.onSwap}</small>{q.exchangeChange24h !== undefined && <em className={q.exchangeChange24h >= 0 ? 'up' : 'down'}>{c.day} {pct(q.exchangeChange24h / 100)}</em>}</span>
    )),
    ...(done ?? []).slice(0, 6).map((x) => (
      <a className="sp" key={x.tx} href={`${EXPLORER}/tx/${x.tx}`} target="_blank" rel="noreferrer"><CoinDot base={x.symbol.replace(/^W/, '')} /><b>{x.symbol.replace(/^W/, '')}</b>{dollars(Math.round(x.usdt * 100) / 100)} {x.side === 'buy' ? c.bought : c.sold}<small>{day(x.at)} ↗</small></a>
    )),
  ];
  return (
    <section className="h-strip" aria-label={c.stripLabel} data-n={items.length}>
      {items.length > 0 && <div className="h-belt" style={{ animationDuration: `${items.length * 6}s` }}><div>{items}</div><div aria-hidden inert>{items}</div></div>}
    </section>
  );
}

function Faq({ c, lang }: { c: HomeCopy; lang: Lang }) {
  const [open, setOpen] = useState(0);
  return (
    <section className="h-sec h-two faq" id="faq">
      <div className="h-side"><Rise key={lang}>{c.faqH}</Rise><a className="h-ghost" href="?trust">{c.foot.trust}<Icon name="chevron" size={15} /></a></div>
      <div className="fq">
        {c.faq.map(([q, a], i) => (
          <div key={q} className={open === i ? 'on' : ''}>
            <h3><button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} aria-controls={`fq-${i}`}><span>{q}</span><i><Icon name="plus" size={16} /></i></button></h3>
            <div className="fq-a" id={`fq-${i}`} hidden={open !== i}><p>{a}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Foot({ c, onLang }: { c: HomeCopy; onLang: () => void }) {
  const on = useMoving();
  return (
    <footer className="h-foot">
      <div className="h-foot-row">
        <span><span className="orb" aria-hidden />Moa · {c.foot.state}</span>
        <nav aria-label="Moa">
          <a href="?trust">{c.foot.trust}</a>
          <a href="?vault">{c.foot.vaults}</a>
          <a href={FACTORY_CODE} target="_blank" rel="noreferrer">{c.foot.source}</a>
          <a href={REPO} target="_blank" rel="noreferrer">{c.foot.code}</a>
        </nav>
        <span className="h-foot-set">
          {!systemStill() && <button type="button" onClick={() => setStill(on)}><Icon name={on ? 'pause' : 'play'} size={15} />{on ? c.foot.still : c.foot.play}</button>}
          <button type="button" onClick={onLang}><Icon name="globe" size={15} />{c.nav.lang}</button>
        </span>
      </div>
      <div className="h-word" aria-hidden>moa</div>
    </footer>
  );
}
