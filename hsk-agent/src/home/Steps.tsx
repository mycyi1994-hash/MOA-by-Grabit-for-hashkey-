// How it works, in three steps: the words on the left, the step picked drawn on a white stage. The steps go by once
// while they are on screen and then rest; a press picks one and ends that. The limits drawn are what a new vault
// starts with (MoaVaultFactory v3). The last step shows the vault's latest real trade when the explorer answers.
import { useEffect, useState } from 'react';
import { Icon } from '../Icons.tsx';
import { STRINGS } from '../i18n.ts';
import type { Lang } from '../lang.ts';
import { Mark } from '../Mark.tsx';
import type { RuleId } from '../agents.ts';
import type { HomeCopy } from './copy.ts';
import { CoinDot } from './CoinDot.tsx';
import { dollars, trades, useRead, useSeen } from './live.ts';
import { moving } from './still.ts';
import { Rise } from './Rise.tsx';
import { EXPLORER } from './links.ts';

const STEP_MS = 5200;
const FAN: { rule: RuleId; coin: string }[] = [{ rule: 'daily', coin: 'BTC' }, { rule: 'rsiDca', coin: 'ETH' }, { rule: 'trendDca', coin: 'HSK' }];
const LIMITS = { trade: 50, day: 100, stop: 15 };

export default function Steps({ c, lang }: { c: HomeCopy; lang: Lang }) {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(moving);
  const [ref, seen] = useSeen<HTMLElement>(0.35);
  useEffect(() => {
    if (!auto || !seen) return;
    const id = setTimeout(() => (step < 2 ? setStep(step + 1) : setAuto(false)), STEP_MS);
    return () => clearTimeout(id);
  }, [auto, seen, step]);
  const pick = (i: number) => { setAuto(false); setStep(i); };
  return (
    <section className="h-sec h-two how" ref={ref}>
      <div>
        <Rise>{c.howH}</Rise>
        <ol className="st">
          {c.steps.map((s, i) => (
            <li key={s.t} className={i === step ? 'on' : i < step ? 'done' : ''}>
              <button type="button" onClick={() => pick(i)} aria-current={i === step ? 'step' : undefined}><i>{i + 1}</i><span><b>{s.t}</b><em>{s.p}</em></span></button>
            </li>
          ))}
        </ol>
      </div>
      <div className="st-stage" key={step}>{step === 0 ? <Made c={c} /> : step === 1 ? <Limits c={c} lang={lang} /> : <Watch c={c} lang={lang} on={seen} />}</div>
    </section>
  );
}

/** The note an agent leaves on chain with its trade ("… ETH aiPilot: rebalance to 20%, auto"), in plain words; nothing when it says something else. */
function reason(note: string, c: HomeCopy, names: Record<string, string>): string | undefined {
  const m = /\b(?:BTC|ETH|HSK) (\w+): (signal on|signal off|rebalance to (\d+)%)/.exec(note);
  if (!m) return undefined;
  const say = m[3] ? c.notes.share(m[3]) : m[2] === 'signal on' ? c.notes.on : c.notes.off;
  return names[m[1]] ? `${names[m[1]]} · ${say}` : say;
}

function Made({ c }: { c: HomeCopy }) {
  return (
    <div className="st-art made" aria-hidden>
      <span className="st-pill" style={{ ['--i' as string]: 0 }}><Icon name="user" size={18} />{c.wallet}</span>
      <svg className="st-wire" viewBox="0 0 20 90" width="20" height="90"><path d="M10 0V90" pathLength={1} /></svg>
      <span className="st-safe" style={{ ['--i' as string]: 4 }}><span className="st-safe-lid"><Icon name="shield" size={18} /></span><b>{c.yourVault}</b><small><Icon name="check" size={14} />{c.made}</small></span>
    </div>
  );
}

function Limits({ c, lang }: { c: HomeCopy; lang: Lang }) {
  const t = STRINGS[lang];
  return (
    <div className="st-art limits" aria-hidden>
      <div className="st-fan">{FAN.map((f, i) => <span key={f.rule} className={i === 1 ? 'on' : ''} style={{ ['--i' as string]: i }}><Mark rule={f.rule} base={f.coin} /><b>{t.agNick[f.rule]}</b></span>)}</div>
      <ul className="st-dials">
        {([[c.perTrade, dollars(LIMITS.trade), 34], [c.perDay, dollars(LIMITS.day), 62], [c.stop, `−${LIMITS.stop}%`, 22]] as const).map(([k, v, w], i) => (
          <li key={k} style={{ ['--i' as string]: i + 3 }}><span>{k}</span><i><u style={{ width: `${w}%` }} /></i><b>{v}</b></li>
        ))}
      </ul>
    </div>
  );
}

function Watch({ c, lang, on }: { c: HomeCopy; lang: Lang; on: boolean }) {
  const got = useRead(trades, on);
  const [off, setOff] = useState(false);
  const last = got?.[0];
  const coin = last ? last.symbol.replace(/^W/, '') : 'BTC';
  const why = last && reason(last.note, c, STRINGS[lang].agNick);
  if (got === undefined) return <div className="st-art watch" aria-busy="true" />;
  return (
    <div className="st-art watch">
      <div className="st-bubble" style={{ ['--i' as string]: 0 }}>
        <header><CoinDot base={coin} size={38} /><b>{coin} {dollars(last ? Math.round(last.usdt * 100) / 100 : 5)} {last?.side === 'sell' ? c.sold : c.bought}</b><small>{last ? c.lastReal : c.exampleTag}</small></header>
        {(why || !last) && <p><span>{c.why}</span>{why ?? c.exampleWhy}</p>}
        {last && <a href={`${EXPLORER}/tx/${last.tx}`} target="_blank" rel="noreferrer">{new Date(last.at).toLocaleString(lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ↗</a>}
      </div>
      <button type="button" className="st-stop" style={{ ['--i' as string]: 3 }} aria-pressed={off} onClick={() => setOff(!off)}><Icon name={off ? 'play' : 'pause'} size={18} />{off ? c.paused : c.pause}</button>
    </div>
  );
}
