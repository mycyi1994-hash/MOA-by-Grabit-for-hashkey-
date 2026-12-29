// "Try to take the money": the vault page's own test (src/vaultProbe.ts), run from the home page on the vault Moa's
// agent trades from. Six simulated calls at one block; the contract answers, and its error is shown as it gave it.
// Nothing runs until the button is pressed.
import { useRef, useState } from 'react';
import { Icon } from '../Icons.tsx';
import { STRINGS } from '../i18n.ts';
import type { Lang } from '../lang.ts';
import { SHOWCASE_VAULT } from '../routes.ts';
import { ORDER, chain, lookOf, tried, why } from '../VaultProbe.tsx';
import { runProbe, strangerFrom, type AttemptId, type ProbeResult } from '../vaultProbe.ts';
import type { HomeCopy } from './copy.ts';
import { moving } from './still.ts';

/** One answer after another, so each can be read as it lands. They were all asked at once. */
const TURN_MS = 420;

export default function Probe({ c, lang }: { c: HomeCopy; lang: Lang }) {
  const t = STRINGS[lang];
  const [res, setRes] = useState<ProbeResult | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  const [shown, setShown] = useState(0);
  const [at, setAt] = useState<AttemptId>(ORDER[0]);
  const run = useRef(0);

  const start = async () => {
    const mine = ++run.current;
    setState('busy'); setRes(null); setShown(0); setAt(ORDER[0]);
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    try {
      const got = await runProbe(chain, SHOWCASE_VAULT, strangerFrom(bytes, [SHOWCASE_VAULT]));
      if (run.current !== mine) return;
      setRes(got);
      for (let i = 1; i <= got.rows.length; i++) {
        setShown(i); setAt(got.rows[i - 1].id);
        if (moving()) await new Promise((ok) => setTimeout(ok, TURN_MS));
        if (run.current !== mine) return;
      }
      setAt(got.rows[0].id); setState('done');
    } catch { if (run.current === mine) setState('failed'); }
  };

  const rows = ORDER.map((id, i) => ({ id, row: res && i < shown ? res.rows.find((r) => r.id === id) : undefined }));
  const row = rows.find((r) => r.id === at)?.row;
  const look = row && lookOf(row);
  const s = res?.summary;

  return (
    <div className="pb" data-state={state}>
      <ol className="pb-list">
        {rows.map(({ id, row: r }, i) => {
          const l = r && lookOf(r);
          return (
            <li key={id}>
              <button type="button" className={`${id === at && r ? 'on' : ''} ${l ?? ''}`} disabled={!r} aria-pressed={id === at && !!r} onClick={() => setAt(id)} data-id={id} data-result={l}>
                <i>{!l ? i + 1 : l === 'refused' ? <Icon name="shield" size={15} /> : l === 'passed' ? <Icon name="check" size={15} /> : <Icon name="info" size={15} />}</i>
                <span>{r ? tried(t, r) : t.vpTry[id]}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="pb-stage" data-look={look} aria-live="polite">
        {row && look ? (
          <div className="pb-answer" key={`${row.id}-${row.block}`}>
            <span className="pb-seal"><Icon name={look === 'refused' ? 'shield' : look === 'passed' ? 'check' : 'info'} size={34} /></span>
            <b>{look === 'refused' ? t.vpRefused : look === 'passed' ? t.vpPassed : look === 'leak' ? t.vpLeak : look === 'held' ? t.vpHeld : t.vpUntested}</b>
            <p>{row.outcome.kind === 'refused' ? why(t, row.outcome.refusal) : row.outcome.kind === 'passed' ? (row.attack ? t.vpLeakLine : t.vpWouldPlain) : t.vpSkip[row.outcome.why]}</p>
            <dl><dt>{c.probeTech}</dt><dd><code>{row.outcome.kind === 'refused' ? (row.outcome.refusal.name || '—') : row.outcome.kind === 'passed' ? c.probeOk : '—'}</code></dd></dl>
          </div>
        ) : (
          <div className="pb-answer idle">
            <span className="pb-seal"><Icon name="shield" size={34} /></span>
            <p>{state === 'busy' ? c.probeBusy : state === 'failed' ? c.probeFail : c.probeIdle}</p>
          </div>
        )}
        <div className="pb-foot">
          <button type="button" className="h-cta" onClick={() => void start()} disabled={state === 'busy'}>{state === 'busy' ? c.probeBusy : state === 'idle' ? c.probeGo : c.probeAgain}</button>
          {state === 'done' && s && res && <p><b>{s.attacks ? t.vpSum(s.refused, s.attacks) : t.vpSumNone}</b><small>{t.vpAt(res.facts.block.toLocaleString('en-US'))}</small></p>}
        </div>
      </div>
    </div>
  );
}
