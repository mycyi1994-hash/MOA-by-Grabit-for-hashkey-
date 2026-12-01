// The six ready-made liquidity strategies (lpStrategies.ts) outside the studio: as cards in the agent market (DEX side)
// and as a group of rows on the board under the chart (Horizons.tsx). Each is its mark, its name, one plain line and
// one action, which opens the liquidity studio on the Trade screen (HSKSwap side, that coin) with the strategy picked.
// Nothing is supplied from here: the studio asks for the amount and supplies from the user's own wallet, after its own
// confirmation. Only coins with an HSKSwap pool have them (`hasPool`).
import type { CSSProperties } from 'react';
import { useT } from './i18n.ts';
import type { Asset } from './intent.ts';
import { shapeWeight } from './lp.ts';
import { LP_STRATEGIES, type LpStrategy } from './lpStrategies.ts';
import { MarkTile } from './Mark.tsx';
import { Reveal } from './motion.tsx';

/** The liquidity strategies' tile: one family of their own (deep cyan to navy: no green, red or pink, as Mark.tsx). */
const LP_TONE = ['#7fd6f0', '#1f86b8', '#123e7a'] as const;
/** The family's mid colour, for washes around a mark (as `markColor`). */
export const LP_COLOR = LP_TONE[1];

/**
 * The strategy's symbol, read off the strategy itself: liquidity blocks as bars along the price (left is lower), a
 * line at the price; blocks under it buy, over it sell. Their heights follow the shape (even, heavier far out, packed
 * near) and the gap between the price and the first block follows how far the strategy reaches (a crash catcher's
 * blocks start far below). Kept inside the mark's circle of radius ~20 and clear of the coin badge, as Mark.tsx.
 */
export function lpBars(s: LpStrategy): { line: number; bars: { x: number; h: number }[]; w: number } {
  const both = s.goal === 'both';
  const reach = Math.min(1, s.reachPct / (both ? 20 : 30));
  const w = both ? 4 : 6, pitch = both ? 5.5 + reach : 8.5, gap = both ? 2 + 2 * reach : 3 + 6 * reach;
  const span = gap + w + 2 * pitch;
  // The price line: centred for both ways; otherwise on the side the blocks are not on, so the drawing stays centred.
  const line = both ? 32 : s.goal === 'buy' ? 32 + span / 2 : 32 - span / 2;
  const bars: { x: number; h: number }[] = [];
  for (const dir of both ? [-1, 1] : [s.goal === 'buy' ? -1 : 1]) {
    for (let d = 1; d <= 3; d++) bars.push({ x: line + dir * (gap + w / 2 + (d - 1) * pitch), h: 8 + 18 * shapeWeight(s.shape, d, 3) });
  }
  return { line, bars, w };
}
function glyph(s: LpStrategy, ink: string) {
  const { line, bars, w } = lpBars(s), base = 41;
  return <>
    {bars.map((b, i) => <rect key={i} x={(b.x - w / 2).toFixed(2)} y={(base - b.h).toFixed(2)} width={w} height={b.h.toFixed(2)} rx={w / 2.5} fill={ink} />)}
    <path d={`M${line.toFixed(2)} 17V44`} stroke={ink} strokeWidth={3} strokeLinecap="round" opacity=".72" />
    <circle cx={line.toFixed(2)} cy="13.5" r="3.4" fill={ink} />
  </>;
}

/** The strategy's mark in the shape every agent's mark has (`.face.mark`), with the coin's badge. */
export function LpFace({ s, base, size = 'md' }: { s: LpStrategy; base?: string; size?: 'sm' | 'md' | 'lg' }) {
  return <span className={`face mark ${size}`} aria-hidden><MarkTile tone={LP_TONE} base={base} letter={size === 'lg'} glyph={(ink) => glyph(s, ink)} /></span>;
}

/** One strategy as a market card: the mark, the name, one line, and "Start". */
function LpCard({ s, coin, onPick }: { s: LpStrategy; coin: Asset; onPick: () => void }) {
  const { t } = useT();
  const [name, line] = t.lpsStrat[s.id];
  return (
    <Reveal as="article" k={`lp-${s.id}-${coin}`} className="mc lp" data-lp={s.id} data-coin={coin} data-venue="dex" style={{ '--fam': LP_COLOR } as CSSProperties}>
      <header className="mc-top">
        <button className="mc-title" onClick={onPick} tabIndex={-1}>
          <LpFace s={s} base={coin} size="lg" />
          <span className="mc-name"><b>{name}</b><small>{line}</small></span>
        </button>
      </header>
      <footer className="mc-foot">
        <button className="mp-run" data-act="lp" onClick={onPick}>{t.lpbStart}</button>
      </footer>
    </Reveal>
  );
}

/**
 * The agent market's liquidity section (DEX side): the six strategies on the coin picked, in the market's card grid.
 * It stands where the exchange side has its exchange-only strategies: what only the DEX has.
 */
export function LpSection({ coin, onPick }: { coin: Asset; onPick: (asset: Asset, s: LpStrategy) => void }) {
  const { t } = useT();
  return (
    <section className="mp-sec mp-lpsec" aria-label={t.lpbMarket} data-coin={coin}>
      <div className="mp-sec-head"><h2 className="mp-h2" title={t.hzLpSub}>{t.lpbMarket}<small>{coin}</small></h2></div>
      <div className="mp-grid mp-lpgrid">{LP_STRATEGIES.map((s) => <LpCard key={s.id} s={s} coin={coin} onPick={() => onPick(coin, s)} />)}</div>
    </section>
  );
}
