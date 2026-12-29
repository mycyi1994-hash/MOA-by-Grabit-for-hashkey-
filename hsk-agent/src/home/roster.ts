// The seven agents the home page draws: one of each way of trading, plus Moa's default, the same seven for every coin and
// chosen for their kind, not for their results. Their names are the app's (home.test.ts keeps the two the same).
import { periodResult, type Agent, type RuleId } from '../agents.ts';

export const ROSTER = [
  { rule: 'break', name: 'Turtle', color: '#23262e' },
  { rule: 'multiTrend', name: 'Century', color: '#2f6df2' },
  { rule: 'ema', name: 'Cruiser', color: '#ec8a12' },
  { rule: 'maEns', name: 'Trio', color: '#8457f5' },
  { rule: 'basket', name: 'Steady Basket', color: '#1b9be0' },
  { rule: 'rsi', name: 'Bounce', color: '#c4960c' },
  { rule: 'daily', name: 'Steady', color: '#12a394' },
] as const satisfies readonly { rule: RuleId; name: string; color: string }[];
export const COINS = [{ sym: 'BTC', name: 'Bitcoin' }, { sym: 'ETH', name: 'Ethereum' }, { sym: 'HSK', name: 'HSK' }] as const;
export const COLOR = Object.fromEntries(ROSTER.map((r) => [r.rule, r.color])) as Partial<Record<RuleId, string>>;
export const nameOf = (rule: RuleId): string => ROSTER.find((r) => r.rule === rule)?.name ?? rule;

/** What is put in, and for how many days: the app's own cards say the same. */
export const STAKE = 1000, YEAR = 365;
export interface Outcome { agent: Agent; made: number; held: number }
/** What an agent of the roster made of $1,000 over the last year, and what holding its coin made. Undefined where the server has no such result. */
export function outcomeOf(all: Agent[] | null | undefined, rule: RuleId, base: string): Outcome | undefined {
  const agent = all?.find((a) => a.rule === rule && a.base === base && a.runnable);
  const r = agent && periodResult(agent, YEAR);
  return r ? { agent, made: STAKE * (1 + r.total), held: STAKE * (1 + r.hold) } : undefined;
}
export const whole = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;

/** What a new vault allows, in dollars (MoaVaultFactory v3). */
export const LIMITS = { trade: 50, day: 100 };
