// How an agent did, said the same way everywhere (market card, the rows under the chart, chat card, detail):
//  - the hero is the agent's OWN result as money, in one sentence ("1년 전 100만원을 맡겼다면 현재 81만원"); never a
//    difference between two returns as a headline, and (owner's copy sweep) no badge or line against holding beside
//    it: the board says what just holding would be once, beside its period (Dock.tsx);
//  - one period for the whole page (3달 / 1년 / 3년), chosen once and remembered.
// The numbers come from each agent's own equity curve; nothing is filled in. A period longer than the agent's record
// shows "—".
import { useEffect, useState } from 'react';
import { LIST_TIERS, byMerit, periodResult, tierOf, type Agent, type ListTier, type Period } from './agents.ts';
import { useT } from './i18n.ts';
import { stakeOf, toneOf, verdictOf, won, type Tone, type Verdict } from './vsHold.ts';
import { CountTo, SlidePill } from './motion.tsx';

export type PeriodDays = 90 | 365 | 1095;
export const PERIODS: PeriodDays[] = [90, 365, 1095];
const DAY = 86_400;

/** One stretch of the record against holding: agents.ts keeps the one definition. */
export type PeriodResult = Period;
export { periodResult };

export { verdictOf, stakeOf, toneOf, won, type Tone, type Verdict };

/** The worst drop of a curve inside the last `days` (0..1). */
export function dropIn(pts: { time: number; value: number }[], days: number): number {
  if (!pts.length) return 0;
  const from = pts[pts.length - 1].time - days * DAY;
  let peak = 0, worst = 0;
  for (const p of pts) { if (p.time < from) continue; peak = Math.max(peak, p.value); if (peak > 0) worst = Math.max(worst, 1 - p.value / peak); }
  return worst;
}

/** The page's period: one for every card, remembered in this browser. */
export function usePeriod(): [PeriodDays, (p: PeriodDays) => void] {
  const [p, setP] = useState<PeriodDays>(() => { try { const v = Number(localStorage.getItem('moa.period')); return (PERIODS as number[]).includes(v) ? v as PeriodDays : 365; } catch { return 365; } });
  const pick = (v: PeriodDays) => { setP(v); try { localStorage.setItem('moa.period', String(v)); } catch { /* storage unavailable */ } };
  // Another list on screen changed it: follow.
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === 'moa.period' && (PERIODS as number[]).includes(Number(e.newValue))) setP(Number(e.newValue) as PeriodDays); };
    addEventListener('storage', on);
    return () => removeEventListener('storage', on);
  }, []);
  return [p, pick];
}

export function PeriodSwitch({ value, onChange }: { value: PeriodDays; onChange: (p: PeriodDays) => void }) {
  const { t } = useT();
  return (
    <div className="pf-switch" role="group" aria-label={t.pfPeriod}>
      <SlidePill dep={value} />
      {PERIODS.map((p) => <button key={p} className={value === p ? 'on' : ''} aria-pressed={value === p} onClick={() => onChange(p)}>{t.pfName[p]}</button>)}
    </div>
  );
}

/**
 * The hero, one sentence: "1년 전 100만원을 맡겼다면 현재" over the agent's money. Same slot and size up or down.
 * Inside a Reveal the amount counts up from what was put in, and travels to the new figure when the period changes.
 */
export function MoneyHero({ a, period, size = 'md' }: { a: Agent; period: PeriodDays; size?: 'md' | 'lg' | 'sm' }) {
  const { t, lang } = useT();
  const r = periodResult(a, period), stake = stakeOf(lang);
  return (
    <div className={`pf-hero ${size}`}>
      <small>{t.pfIf(t.pfName[period], won(lang, stake))}</small>
      {r ? <b><CountTo value={stake * (1 + r.total)} from={stake} format={(v) => won(lang, v)} /></b> : <b className="pf-none">—</b>}
    </div>
  );
}

/* ---------- lists by tier, not rank ---------- */

export { LIST_TIERS };
export type { ListTier };
/** Folded by default: the classics, and the lab with its one-line warning. */
export const FOLDED: ReadonlySet<ListTier> = new Set<ListTier>(['classic', 'lab']);

/** Each agent's tier, from the one rule in agents.ts (`tierOf`). */
export function tiersOf(list: Agent[]): Map<string, ListTier> {
  return new Map(list.map((a) => [a.id, tierOf(a)]));
}

/** Group a list by tier, each group in Moa's own order. Empty groups are left out. */
export function byTier(list: Agent[]): { tier: ListTier; agents: Agent[] }[] {
  const tiers = tiersOf(list);
  return LIST_TIERS.map((tier) => ({ tier, agents: list.filter((a) => tiers.get(a.id) === tier).sort(byMerit) })).filter((g) => g.agents.length);
}
