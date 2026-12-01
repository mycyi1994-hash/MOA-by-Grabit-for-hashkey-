// Ready-made liquidity strategies. A strategy only picks the goal, the shape and how far the blocks reach (the same
// distance on both sides); the amount stays the user's. No past or expected returns are shown for them.
import { defaultPlan, type Goal, type LpPlan, type Shape } from './lp.ts';
import { ASSETS, type Asset } from './intent.ts';
import { widthFor } from './lpTalk.ts';

export type LpStrategyId = 'slowBuy' | 'dipLadder' | 'crashCatcher' | 'takeProfit' | 'rangeFees' | 'wideGrid';
export interface LpStrategy { id: LpStrategyId; goal: Goal; shape: Exclude<Shape, 'custom'>; reachPct: number }

/** In the order a beginner should see them: buying first, then selling, then both ways. */
export const LP_STRATEGIES: readonly LpStrategy[] = [
  { id: 'slowBuy', goal: 'buy', shape: 'spot', reachPct: 8 },
  { id: 'dipLadder', goal: 'buy', shape: 'bidask', reachPct: 15 },
  { id: 'crashCatcher', goal: 'buy', shape: 'bidask', reachPct: 30 },
  { id: 'takeProfit', goal: 'sell', shape: 'spot', reachPct: 15 },
  { id: 'rangeFees', goal: 'both', shape: 'curve', reachPct: 4 },
  { id: 'wideGrid', goal: 'both', shape: 'spot', reachPct: 20 },
];

/** The plan fields a strategy sets; amounts are left as they are. */
export const strategyPlan = (s: LpStrategy): { goal: Goal; shape: Exclude<Shape, 'custom'>; step: number; perSide: number; perSideUp?: number; reachPct: number } =>
  ({ goal: s.goal, shape: s.shape, reachPct: s.reachPct, ...widthFor(s.reachPct) });

/* ---------- opening the studio on one strategy (the agent market's cards, the board under the chart) ---------- */

/** The coins with an HSKSwap pool: liquidity exists only there. */
export const hasPool = (coin: string): coin is Asset => (ASSETS as readonly string[]).includes(coin);
export const lpStrategyById = (id: string): LpStrategy | undefined => LP_STRATEGIES.find((s) => s.id === id);

/**
 * The studio's plan for a strategy on a coin: a fresh plan (no amounts: those stay the user's to choose in the studio)
 * with the strategy's goal, shape and width. The same fields the studio's own list sets (`strategyPlan`).
 */
export function presetPlan(asset: Asset, s: LpStrategy): LpPlan {
  return { ...defaultPlan(asset), ...strategyPlan(s) };
}

/**
 * The ready-made strategy a plan is, or null: its goal and shape, and the width the strategy fits to (the same count
 * on both sides). The studio starts with this one picked.
 */
export function strategyOf(plan: Pick<LpPlan, 'goal' | 'shape' | 'step' | 'perSide' | 'perSideUp'>): LpStrategyId | null {
  return LP_STRATEGIES.find((x) => {
    const w = widthFor(x.reachPct);
    return x.goal === plan.goal && x.shape === plan.shape && w.step === plan.step && w.perSide === plan.perSide && (plan.perSideUp ?? plan.perSide) === plan.perSide;
  })?.id ?? null;
}
