// Small pieces every part of the home page uses: icons, the marks of coins and agents, headings that come up word by
// word, and steps that go by while they are on screen.
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import type { RuleId } from '../agents.ts';
import { RuleGlyph } from '../Mark.tsx';
import { moving } from './still.ts';
import { COLOR } from './roster.ts';

const ICON = {
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  out: <path d="M7 17 17 7M8 7h9v9" />,
  check: <path d="m4 12.5 5 5L20 6.5" />,
  close: <path d="M18 6 6 18M6 6l12 12" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" />,
  pause: <path d="M8 5v14M16 5v14" />,
  again: <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5" />,
  shield: <path d="M12 3 4.5 6v5.5c0 4.7 3.2 8 7.5 9.5 4.3-1.5 7.5-4.8 7.5-9.5V6zm-3.5 9 2.5 2.5 4.5-5" />,
  stop: <><circle cx="12" cy="12" r="9" /><path d="m5.7 5.7 12.6 12.6" /></>,
  wallet: <path d="M19 8V6a2 2 0 0 0-2-2H5.5a2.5 2.5 0 0 0 0 5H19a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 17.5v-11M16.5 14.5h.01" />,
  swap: <path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" />,
} as const;
export type Ico = keyof typeof ICON;
export function Ico({ n, size = 16, w = 2 }: { n: Ico; size?: number; w?: number }) {
  return <svg className={`ico ico-${n}`} viewBox="0 0 24 24" style={{ width: size, height: size }} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[n]}</svg>;
}

// BTC, ETH and USDT from the Simple Icons set (CC0); HSK's letter is Moa's own drawing. They name the coin a row is about.
const COIN: Record<string, ReactNode> = {
  BTC: <path fill="#f7931a" d="M23.638 14.904c-1.602 6.43-8.113 10.34-14.542 8.736C2.67 22.05-1.244 15.525.362 9.105 1.962 2.67 8.475-1.243 14.9.358c6.43 1.605 10.342 8.115 8.738 14.548v-.002zm-6.35-4.613c.24-1.59-.974-2.45-2.64-3.03l.54-2.153-1.315-.33-.525 2.107c-.345-.087-.705-.167-1.064-.25l.526-2.127-1.32-.33-.54 2.165c-.285-.067-.565-.132-.84-.2l-1.815-.45-.35 1.407s.975.225.955.236c.535.136.63.486.615.766l-1.477 5.92c-.075.166-.24.406-.614.314.015.02-.96-.24-.96-.24l-.66 1.51 1.71.426.93.242-.54 2.19 1.32.327.54-2.17c.36.1.705.19 1.05.273l-.51 2.154 1.32.33.545-2.19c2.24.427 3.93.257 4.64-1.774.57-1.637-.03-2.58-1.217-3.196.854-.193 1.5-.76 1.68-1.93h.01zm-3.01 4.22c-.404 1.64-3.157.75-4.05.53l.72-2.9c.896.23 3.757.67 3.33 2.37zm.41-4.24c-.37 1.49-2.662.735-3.405.55l.654-2.64c.744.18 3.137.524 2.75 2.084v.006z" />,
  ETH: <path fill="#4c65d8" d="M11.944 17.97L4.58 13.62 11.943 24l7.37-10.38-7.372 4.35h.003zM12.056 0L4.69 12.223l7.365 4.354 7.365-4.35L12.056 0z" />,
  USDT: <path fill="#1a9b76" d="M18.7538 10.5176c0 .6251-2.2379 1.1483-5.2381 1.2812l.0028.0007c-.0848.0064-.5233.0325-1.5012.0325-.7778 0-1.33-.0233-1.5237-.0325-3.0059-.1322-5.2495-.6555-5.2495-1.2819s2.2436-1.149 5.2495-1.2834v2.0442c.1965.0142.7594.0474 1.5372.0474.9334 0 1.4008-.0389 1.4849-.0466V9.2356c2.9994.1337 5.2381.657 5.2381 1.282zm5.19.5466L12.1248 22.389a.1803.1803 0 0 1-.2496 0L.0562 11.0635a.1781.1781 0 0 1-.0382-.2079l4.3762-9.1921a.1767.1767 0 0 1 .1626-.1026h14.8878a.1768.1768 0 0 1 .1612.1032l4.3762 9.1922a.1782.1782 0 0 1-.0382.2079zm-4.478-.4038c0-.8068-2.5515-1.4799-5.9473-1.6369V7.195h4.186V4.4055H6.3076V7.195h4.1852v1.8286c-3.4018.1562-5.9601.83-5.9601 1.6376 0 .8075 2.5583 1.4806 5.9601 1.6376v5.8618h3.025v-5.8639c3.394-.1563 5.948-.8295 5.948-1.6363z" />,
  HSK: <path d="M6 4v16M18 4v16M6 12h12" fill="none" stroke="#6d4ce0" strokeWidth="4.6" strokeLinecap="round" />,
};
export function CoinLogo({ sym, size }: { sym: string; size: number }) {
  return <span className="logo" style={{ width: size, height: size }} aria-hidden><svg viewBox="0 0 24 24" style={{ width: '54%', height: '54%' }}>{COIN[sym] ?? <text x="12" y="17" textAnchor="middle" fontSize="15" fontWeight="800" fill="currentColor">{sym.slice(0, 1)}</text>}</svg></span>;
}
/** An agent's own symbol (src/Mark.tsx) in the colour it has on this page. */
export function AgentLogo({ rule, size, full }: { rule: RuleId; size: number; full?: boolean }) {
  return <span className="logo" style={{ width: size, height: size, color: full ? '#fff' : COLOR[rule], ...(full && { background: COLOR[rule] }) }} aria-hidden><RuleGlyph rule={rule} size={Math.round(size * 0.66)} /></span>;
}

/** True while the element is on screen. */
export function useInView<T extends Element>(threshold = 0) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}
/** 0, 1, … `n` - 1 and again, a step every `ms`, while it is on screen and things may move. */
export function useSteps<T extends Element>(n: number, ms: number, first = 0) {
  const [ref, seen] = useInView<T>(0.25);
  const [at, setAt] = useState(first);
  useEffect(() => {
    if (!seen) return;
    const t = setInterval(() => { if (moving()) setAt((i) => (i + 1) % n); }, ms);
    return () => clearInterval(t);
  }, [seen, n, ms]);
  return [ref, at, seen] as const;
}

/** A heading whose words come up one after another as it is reached. */
export function Words({ children }: { children: string }) {
  const [ref, seen] = useInView<HTMLHeadingElement>(0.6);
  const [on, setOn] = useState(false);
  useEffect(() => { if (seen) setOn(true); }, [seen]);
  return <h2 ref={ref} className={`wd${on ? ' on' : ''}`}>{children.split(' ').map((w, i) => <Fragment key={i}>{i ? ' ' : ''}<span style={{ ['--i' as string]: i }}>{w}</span></Fragment>)}</h2>;
}
