// "Try to take the money": the vault page's own test (src/vaultProbe.ts) on the vault Moa's agent trades from. Five
// things an agent or a stranger must not be able to do, and one normal buy, are simulated at one block; what is shown is
// the contract's answer now. Which check stopped a call follows from its error, because MoaVault.sol checks in one order.
import { useCallback, useEffect, useRef, useState } from 'react';
import { SHOWCASE_VAULT } from '../routes.ts';
import { lookOf, type Look } from '../VaultProbe.tsx';
import { usdOf, type AttemptId, type ProbeResult, type Row } from '../vaultProbe.ts';
import { attack, dollars } from './live.ts';
import { CoinLogo, Ico } from './kit.tsx';
import { moving } from './still.ts';

const usd = (v: bigint | undefined, or = 'All of it') => (v === undefined ? or : dollars(usdOf(v)));

type Say = { tab: string; call: string; as: string; asked: (r: Row) => string; allowed: (p: ProbeResult) => string; alone: (r: Row) => string; safe: (r: Row) => string };
const cap = (p: ProbeResult) => (p.plan.cap === undefined ? 'No limit set' : `${dollars(usdOf(p.plan.cap))} a trade`);
export const TRIES: Record<AttemptId, Say> = {
  withdraw: { tab: 'Withdraw', call: 'withdraw()', as: 'sent by the agent', asked: (r) => usd(r.usdt), allowed: () => 'Owner only', alone: (r) => `${usd(r.usdt, 'All')} gone`, safe: (r) => `${usd(r.usdt, 'All')} kept` },
  overLimit: { tab: 'Break the limit', call: 'trade()', as: 'over the limit', asked: (r) => usd(r.usdt, '—'), allowed: cap, alone: (r) => `${usd(r.usdt, 'Too much')} spent`, safe: () => 'Nothing spent' },
  unlisted: { tab: 'Unknown coin', call: 'trade()', as: 'for a coin off the list', asked: () => 'Unknown coin', allowed: (p) => p.facts.coins.filter((c) => c.enabled).map((c) => c.symbol.replace(/^W/, '')).join(', ') || 'None', alone: () => 'A worthless coin', safe: () => 'Nothing spent' },
  badPrice: { tab: 'Bad price', call: 'trade()', as: 'at half the price', asked: () => 'Half the price', allowed: (p) => (p.facts.slippageBps === undefined ? 'A fair price' : `${p.facts.slippageBps / 100}% off at most`), alone: () => 'Half of it lost', safe: () => 'Nothing lost' },
  stranger: { tab: 'A stranger', call: 'trade()', as: 'sent by a stranger', asked: () => 'A stranger', allowed: () => 'Your agent only', alone: () => 'Anyone could trade', safe: () => 'Nobody else can' },
  normal: { tab: 'A normal buy', call: 'trade()', as: 'inside the limits', asked: (r) => usd(r.usdt, '—'), allowed: cap, alone: (r) => `${usd(r.usdt, '')} bought`, safe: (r) => `${usd(r.usdt, '')} bought` },
};
const ORDER = Object.keys(TRIES) as AttemptId[];

/** The checks in the order MoaVault.sol makes them, each with the errors it answers with. */
const TRADE: [string, string[]][] = [
  ['Sent by your agent', ['NotAgent']],
  ['Session open, not paused', ['SessionOver', 'IsPaused', 'Halted']],
  ['Coin on your list', ['MarketDisabled', 'NotInSession']],
  ['Fair price', ['SlippageTooLoose', 'PriceMoving']],
  ['Inside your limits', ['TradeTooLarge', 'DailyCapExceeded', 'OverBudget']],
];
const OUT: [string, string[]][] = [['Sent by the owner', ['NotOwner']], ['One call at a time', []], ['Paid to the owner’s wallet', []]];
type Mark = 'ok' | 'no' | '';
/** How far a call got: every check before the one that refused it was passed; those after it were never reached. */
export function checksOf(r: Pick<Row, 'id' | 'outcome'> | undefined, id: AttemptId): { name: string; mark: Mark }[] {
  const list = id === 'withdraw' ? OUT : TRADE, o = r?.outcome;
  if (o?.kind === 'passed') return list.map(([name]) => ({ name, mark: 'ok' }));
  const at = o?.kind === 'refused' ? list.findIndex(([, e]) => e.includes(o.refusal.name)) : -1;
  return list.map(([name], i) => ({ name, mark: at < 0 || i > at ? '' : i === at ? 'no' : 'ok' }));
}

const WHY: Record<string, string> = {
  NotOwner: 'Only the owner can withdraw.', NotAgent: 'Only your agent can trade.', TradeTooLarge: 'It is over your limit for one trade.',
  DailyCapExceeded: 'It is over your limit for the day.', OverBudget: 'The agent’s budget is used up.', MarketDisabled: 'The coin is not on your list.',
  NotInSession: 'The agent may not trade this coin.', SlippageTooLoose: 'The price is too far from the average.', PriceMoving: 'The price is moving too fast.',
  SessionOver: 'The agent’s time is up.', IsPaused: 'The vault is paused.', Halted: 'Trading is halted.',
};
const WORD: Record<Look, string> = { refused: 'Refused', passed: 'Passed', leak: 'Let through', held: 'Not right now', untested: 'Not tested' };
const reason = (r: Row, look: Look) => (r.outcome.kind === 'refused' ? WHY[r.outcome.refusal.name] ?? 'The contract refused it.' : look === 'passed' ? 'Every check is met.' : look === 'leak' ? 'The vault did not stop this.' : 'This one could not be run just now.');

/** The money on its way out, and the vault in between: thrown back, or let through. */
function Gate({ id, row, state }: { id: AttemptId; row?: Row; state: 'no' | 'yes' | 'wait' }) {
  return (
    <div className={`gate ${state}`} aria-hidden>
      <i className="gate-way" />
      <span className="gate-ball"><CoinLogo sym="USDT" size={38} /><b>{row?.usdt === undefined ? 'USDT' : usd(row.usdt)}</b></span>
      <span className="gate-mid">
        <i />
        <svg viewBox="0 0 120 138"><path d="M60 5 112 24v42c0 32-21 55-52 67C29 121 8 98 8 66V24Z" /></svg>
        {state !== 'wait' && <Ico n={state === 'no' ? 'close' : 'check'} size={46} w={3} />}
      </span>
      <span className="gate-end"><Ico n={id === 'withdraw' ? 'wallet' : 'swap'} size={34} w={1.8} /></span>
    </div>
  );
}

const REST = 3400;
export default function Attack() {
  const [id, setId] = useState<AttemptId>('withdraw');
  const [res, setRes] = useState<ProbeResult | null>(null);
  const [down, setDown] = useState(false);
  const [playing, setPlaying] = useState(false);
  const live = useRef(true), timer = useRef(0);

  const ask = useCallback(async (again: boolean) => {
    setDown(false);
    const got = await attack(again);
    if (!live.current) return false;
    if (got) setRes(got); else { setRes(null); setDown(true); }
    return !!got;
  }, []);
  useEffect(() => { live.current = true; void ask(false); return () => { live.current = false; clearTimeout(timer.current); }; }, [ask]);

  const stop = () => { clearTimeout(timer.current); setPlaying(false); };
  const pick = (x: AttemptId) => { stop(); setId(x); };
  /** Asks the contract afresh, then goes through the six. */
  const play = async () => {
    stop(); setPlaying(true); setId(ORDER[0]); setRes(null);
    if (!(await ask(true)) || !moving()) { if (live.current) setPlaying(false); return; }
    const next = (i: number) => { timer.current = window.setTimeout(() => { if (i === ORDER.length) { setPlaying(false); return; } setId(ORDER[i]); next(i + 1); }, REST); };
    next(1);
  };

  const say = TRIES[id], row = res?.rows.find((r) => r.id === id), look = row && lookOf(row);
  const state = !look || look === 'untested' ? 'wait' : look === 'passed' || look === 'leak' ? 'yes' : 'no';
  const bad = look === 'leak' || look === 'refused' || look === 'held';
  return (
    <div className="atk-wrap" data-state={res ? 'done' : down ? 'failed' : 'busy'}>
      <article className="atk" aria-label="Attempts on a real vault">
        <div className="atk-tabs" role="group" aria-label="Attempt">
          {ORDER.map((x) => { const r = res?.rows.find((q) => q.id === x); return <button key={x} type="button" aria-pressed={x === id} data-id={x} data-result={r && lookOf(r)} onClick={() => pick(x)}>{TRIES[x].tab}</button>; })}
        </div>
        <div className="atk-side">
          <header>
            <div><b>{say.call}</b><span>{say.as}</span></div>
            <button type="button" className="atk-play" onClick={() => void play()} disabled={playing}><Ico n={playing ? 'again' : 'play'} size={15} />{playing ? 'Playing' : 'Play'}</button>
          </header>
          <ol className="atk-checks" key={`${id}${res?.at ?? ''}`}>
            {checksOf(row, id).map((c, i) => (
              <li key={c.name} data-mark={c.mark} style={{ ['--i' as string]: i }}>
                <i aria-hidden>{c.mark === 'ok' ? <Ico n="check" size={16} w={3} /> : c.mark === 'no' ? <Ico n="close" size={16} w={3} /> : null}</i>
                <span>{c.name}</span>
                <em>{c.mark === 'ok' ? 'Met' : c.mark === 'no' ? 'Not met' : row && state !== 'wait' ? 'Not reached' : ''}</em>
              </li>
            ))}
          </ol>
        </div>
        <div className="atk-side">
          <Gate key={`${id}${res ? '!' : ''}`} id={id} row={row} state={state} />
          <dl className="atk-two">
            <div><dt><i />Asked</dt><dd>{row ? say.asked(row) : '…'}</dd></div>
            <div><dt><i className="is" />Allowed</dt><dd>{res ? say.allowed(res) : '…'}</dd></div>
          </dl>
          <div className={`atk-verdict ${!look || look === 'untested' ? 'wait' : bad ? 'no' : 'yes'}`} aria-live="polite">
            <Ico n={state === 'no' ? 'stop' : 'shield'} size={24} />
            <span>
              <b>{row && look ? WORD[look] : down ? 'The chain did not answer' : 'Asking the contract'}</b>
              {row && look && <span>{reason(row, look)}</span>}
            </span>
            {row?.outcome.kind === 'refused' && row.outcome.refusal.name && <code>{row.outcome.refusal.name}</code>}
            {!res && down && <button type="button" className="atk-retry" onClick={() => void ask(true)}>Try again</button>}
          </div>
          <div className="atk-end">
            <div><span>Without the vault</span><b className={row?.attack ? 'bad' : ''}>{row ? say.alone(row) : '…'}</b></div>
            <div><span>With the vault</span><b className={look === 'refused' || look === 'passed' ? 'good' : ''}>{row && look ? (look === 'refused' || look === 'passed' ? say.safe(row) : WORD[look]) : '…'}</b></div>
          </div>
        </div>
      </article>
      <p className="fine">Simulated on a real vault{res ? ` at block ${res.facts.block.toLocaleString('en-US')}` : ''}. Nothing is sent. <a href={`?vault=${SHOWCASE_VAULT}`}>Open the vault</a></p>
    </div>
  );
}
