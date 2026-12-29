// The vault's rules as the contract has them (contracts/src/MoaVault.sol; home.test.ts checks every line is really there),
// read line by line, and what the same contract answers to the five attempts now.
import { attackOnce, useRead } from './live.ts';
import { Ico, useSteps } from './kit.tsx';

export const RULES = [
  '// Only the owner can take funds out, and only to the owner.',
  'function withdraw(address token, uint256 amount)',
  '    external onlyOwner',
  '',
  '// Every trade the agent asks for',
  'if (msg.sender != agent) revert NotAgent();',
  'if (paused) revert IsPaused();',
  'if (!m.enabled) revert MarketDisabled();',
  'if (minOut < floor) revert SlippageTooLoose(minOut, floor);',
  'if (notional > cap) revert TradeTooLarge(notional, cap);',
];
const KEY = new Set(['function', 'external', 'if', 'revert', 'address', 'uint256']);
const TOKEN = /(\/\/.*)|([A-Za-z_]\w*)|([^A-Za-z_/]+|\/)/g;
const ink = (line: string) => [...line.matchAll(TOKEN)].map(([t, note, word], i) => <span key={i} className={note ? 'ck-note' : !word ? undefined : KEY.has(word) ? 'ck-key' : /^[A-Z]/.test(word) ? 'ck-type' : undefined}>{t}</span>);

export default function Rule() {
  const [ref, at, seen] = useSteps<HTMLDivElement>(RULES.length + 6, 620);
  const s = useRead(attackOnce, seen)?.summary, end = at >= RULES.length;
  return (
    <div className="rc" ref={ref} style={{ ['--line' as string]: Math.min(at, RULES.length - 1) }}>
      <i className="rc-line" aria-hidden data-end={end || undefined} />
      <pre tabIndex={0} aria-label="The vault's rules in Solidity"><code>{RULES.map((l, i) => <span key={i}>{ink(l)}{'\n'}</span>)}</code></pre>
      {s && s.attacks > 0 && <div className="rc-out"><span className="orb" aria-hidden /><b>{s.refused} of {s.attacks} refused</b><i className={`rc-ok${s.refused === s.attacks ? '' : ' no'}`}><Ico n={s.refused === s.attacks ? 'check' : 'close'} size={15} w={3.4} /></i></div>}
    </div>
  );
}
