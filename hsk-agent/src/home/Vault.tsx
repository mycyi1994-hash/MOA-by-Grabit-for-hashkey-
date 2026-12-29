// The first screen's picture: the vault Moa's agent trades from, as a glass jar with the money that is in it right now
// (one coin is a round number of dollars, read from HSK Chain). Four buttons show what the contract lets through and
// what it refuses; they play by themselves once, then wait. src/home/jar.ts moves the pieces.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../Icons.tsx';
import { SHOWCASE_VAULT } from '../routes.ts';
import { coinsFor, type CoinKind } from './heap.ts';
import { Jar, PASSES, SCENES, WORLD, type SceneId } from './jar.ts';
import { dollars, showcase, useRead } from './live.ts';
import type { HomeCopy } from './copy.ts';
import { moving, useMoving } from './still.ts';

/** How long the picture waits for the chain before it shows a drawing instead of the real money. */
const WAIT_MS = 4000;
const DRAWN: CoinKind[] = [...Array<CoinKind>(20).fill('USDT'), 'BTC', 'BTC', 'ETH', 'ETH', 'ETH', 'HSK', 'HSK'];

export default function Vault({ c }: { c: HomeCopy }) {
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), pile = useRef<HTMLDivElement>(null), agent = useRef<HTMLDivElement>(null);
  const jar = useRef<Jar | null>(null);
  const snap = useRead(showcase);
  const [late, setLate] = useState(false);
  const [scene, setScene] = useState<SceneId>('trade');
  const auto = useRef(true);
  const live = useMoving();

  useEffect(() => { const id = setTimeout(() => setLate(true), WAIT_MS); return () => clearTimeout(id); }, []);
  const real = snap ? coinsFor([{ kind: 'USDT', usd: snap.usdt }, ...snap.holdings.map((h) => ({ kind: h.asset as CoinKind, usd: h.valueUsdt ?? 0 }))]) : null;
  const total = snap ? snap.usdt + snap.holdings.reduce((s, h) => s + (h.valueUsdt ?? 0), 0) : 0;
  const cap = snap?.maxTradeUsdt === undefined ? '' : dollars(snap.maxTradeUsdt);
  const filled = real?.coins.length ? 'real' : snap === null || late || real ? 'drawn' : '';

  // The stage is drawn at its own size and scaled to the room there is.
  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => { stage.current!.style.transform = `scale(${el.clientWidth / WORLD})`; };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!filled) return;
    const j = new Jar(stage.current!, pile.current!, agent.current!);
    jar.current = j;
    const full = j.fill(filled === 'real' ? real!.coins : DRAWN);
    const io = new IntersectionObserver(([e]) => j.visible(e.isIntersecting));
    io.observe(box.current!);
    // Once through the four scenes, unless someone picks one first or things may not move.
    let on = true;
    const rest = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
    void (async () => {
      await full;
      for (const id of SCENES) {
        if (!on || !auto.current || !moving()) return;
        setScene(id);
        if (!(await j.play(id))) return;
        await rest(900);
      }
      if (on && auto.current) { auto.current = false; setScene('trade'); }
    })();
    return () => { on = false; io.disconnect(); j.destroy(); jar.current = null; };
  }, [filled]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (id: SceneId) => { auto.current = false; setScene(id); void jar.current?.play(id); };
  const ok = PASSES[scene];

  return (
    <div className="hv">
      <div className="hv-box" ref={box} data-filled={filled || undefined}>
        <div className="hv-stage" ref={stage} style={{ width: WORLD, height: WORLD }} data-scene={live ? undefined : scene} aria-hidden>
          <JarBack />
          <div className="hv-pile" ref={pile} />
          <div className="hv-agent" ref={agent} data-mood="idle"><Agent /></div>
          <JarFront />
          <span className="hv-tag wallet"><Icon name="user" size={15} />{c.wallet}</span>
          <span className="hv-tag dex">{c.dex}</span>
        </div>
        {filled === 'real'
          ? <a className="hv-label" href={`?vault=${SHOWCASE_VAULT}`}><small>{c.real}</small><b>{dollars(Math.round(total * 100) / 100)}</b><span>{c.unit(dollars(real!.unit))}</span></a>
          : filled === 'drawn' ? <span className="hv-label"><small>{c.drawing}</small></span> : null}
      </div>
      <div className="hv-pick" role="group" aria-label={c.scenesLabel}>
        {SCENES.map((id) => <button key={id} type="button" className={id === scene ? 'on' : ''} aria-pressed={id === scene} onClick={() => pick(id)}>{c.scenes[id].chip}</button>)}
      </div>
      <p className="hv-says" data-ok={ok} aria-live={auto.current ? 'off' : 'polite'}>
        <i><Icon name={ok ? 'check' : 'close'} size={14} />{ok ? c.ok : c.no}</i>
        <span>{c.scenes[scene].line(cap)}</span>
      </p>
    </div>
  );
}

/** Moa's orb with a face and two hands. Its look follows data-mood (home.css). */
export function Agent() {
  return (
    <svg className="moa-bot" viewBox="-60 -70 120 130" width={120} height={130} aria-hidden>
      <defs>
        <radialGradient id="mb-shine" cx=".34" cy=".26" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset=".34" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#5b3fc4" stopOpacity=".28" /></radialGradient>
        <clipPath id="mb-ball"><circle r="38" /></clipPath>
        <filter id="mb-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="11" /></filter>
      </defs>
      <g className="mb-body">
        <path d="M0-38V-52" stroke="#2a2d36" strokeWidth="3" strokeLinecap="round" /><circle className="mb-lamp" cy="-56" r="5.5" />
        <g clipPath="url(#mb-ball)">
          <rect x="-40" y="-40" width="80" height="80" fill="#c7a6ff" />
          <g filter="url(#mb-soft)"><circle cx="-26" cy="22" r="26" fill="#ff9f7a" /><circle cx="24" cy="-20" r="26" fill="#7cc4ff" /><circle cx="26" cy="26" r="22" fill="#8de0b6" /></g>
          <circle r="38" fill="url(#mb-shine)" />
        </g>
        <rect x="-25" y="-15" width="50" height="30" rx="15" fill="#15171c" />
        <g className="mb-eyes" fill="#fff"><rect x="-13" y="-6" width="7" height="12" rx="3.5" /><rect x="6" y="-6" width="7" height="12" rx="3.5" /></g>
        <g className="mb-hurt" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M-14-5l6 5-6 5M14-5l-6 5 6 5" /></g>
        <g className="mb-glad" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round"><path d="M-15 2q5-8 10 0M5 2q5-8 10 0" /></g>
      </g>
      <g className="mb-hands" fill="#2a2d36"><circle cx="-24" cy="38" r="8" /><circle cx="24" cy="38" r="8" /></g>
    </svg>
  );
}

const BODY = 'M150 122H350A78 78 0 0 1 428 200V420A78 78 0 0 1 350 498H150A78 78 0 0 1 72 420V200A78 78 0 0 1 150 122Z';

function JarBack() {
  return (
    <svg className="hv-svg" viewBox="0 0 560 560" aria-hidden>
      <defs>
        <linearGradient id="jb-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".5" stopColor="#eef3ff" stopOpacity=".7" /><stop offset="1" stopColor="#f6ecff" stopOpacity=".8" /></linearGradient>
        <radialGradient id="jb-shade"><stop offset="0" stopColor="#1b2140" stopOpacity=".22" /><stop offset="1" stopColor="#1b2140" stopOpacity="0" /></radialGradient>
        <linearGradient id="jb-pipe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dfe6f7" /><stop offset=".3" stopColor="#fff" /><stop offset="1" stopColor="#d3dcf2" /></linearGradient>
      </defs>
      <ellipse cx="250" cy="510" rx="210" ry="26" fill="url(#jb-shade)" />
      <path d={BODY} fill="url(#jb-glass)" />
      <rect x="424" y="232" width="118" height="60" fill="url(#jb-pipe)" opacity=".75" />
    </svg>
  );
}

function JarFront() {
  return (
    <svg className="hv-svg front" viewBox="0 0 560 560" aria-hidden>
      <defs>
        <linearGradient id="jf-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b9c6ea" /><stop offset=".5" stopColor="#dfe5f5" /><stop offset="1" stopColor="#a9b8e4" /></linearGradient>
        <linearGradient id="jf-lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#343946" /><stop offset="1" stopColor="#15171c" /></linearGradient>
      </defs>
      {/* the pipe a trade leaves by, and its mouth in the wall */}
      <path d="M428 232H542M428 292H542" stroke="url(#jf-edge)" strokeWidth="3" />
      <rect x="534" y="224" width="14" height="76" rx="7" fill="#fff" stroke="#b9c6ea" strokeWidth="2" />
      <path d={BODY} fill="none" stroke="url(#jf-edge)" strokeWidth="4" />
      <rect className="hv-mouth" x="419" y="226" width="16" height="72" rx="8" fill="#fff" stroke="#b9c6ea" strokeWidth="2" />
      {/* light on the glass */}
      <path d="M96 218V392" stroke="#fff" strokeWidth="13" strokeLinecap="round" opacity=".85" />
      <path d="M96 416V428" stroke="#fff" strokeWidth="13" strokeLinecap="round" opacity=".85" />
      <path d="M404 330V414" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".6" />
      {/* the rim and the lid, with the owner's lock */}
      <rect x="138" y="108" width="224" height="24" rx="12" fill="#fff" stroke="#b9c6ea" strokeWidth="2.5" />
      <g className="hv-lid">
        <rect x="126" y="62" width="248" height="50" rx="20" fill="url(#jf-lid)" />
        <rect x="142" y="70" width="216" height="3" rx="1.5" fill="#fff" opacity=".22" />
        <circle cx="250" cy="87" r="17" fill="#fff" />
        <g className="hv-lock" fill="none" stroke="#15171c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path className="hv-shackle" d="M244.500 86V82.500a5.500 5.500 0 0 1 11 0V86" /><rect x="241.500" y="86" width="17" height="11" rx="3" fill="#15171c" /></g>
      </g>
      <g className="hv-flash lid" fill="none" stroke="#e5484d" strokeWidth="5" strokeLinecap="round"><path d="M186 146q64 26 128 0" /><path d="M204 166q46 18 92 0" opacity=".45" /></g>
      <g className="hv-flash pipe" fill="none" stroke="#e5484d" strokeWidth="5" strokeLinecap="round"><path d="M408 214q-26 48 0 96" /><path d="M388 228q-18 34 0 68" opacity=".45" /></g>
    </svg>
  );
}
