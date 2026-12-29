// How it works, as line art on a white stage: a wallet that opens a vault, the two limits on one scale, a week that is
// paused. Drawings of how it works; the only figures are the limits a new vault starts with (MoaVaultFactory v3).
import { LIMITS } from './roster.ts';

export default function HowArt({ step }: { step: number }) {
  return (
    <svg key={step} className="st-art" viewBox="0 0 560 380" role="img" aria-label={['Your wallet opens a vault only it can withdraw from', `At most $${LIMITS.trade} a trade and $${LIMITS.day} a day`, 'A week of trades, paused on Thursday'][step]}>
      {step === 0 ? <Opened /> : step === 1 ? <Limits /> : <Week />}
    </svg>
  );
}

const at = (x: number, y: number, s: number) => ({ animationDelay: `${s}s`, transformOrigin: `${x}px ${y}px` });

function Opened() {
  const V = { x: 372, y: 186 }, BOLT = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return [V.x + 50 * Math.cos(a), V.y + 50 * Math.sin(a)]; });
  return (
    <g>
      <circle cx={V.x} cy={V.y} r={132} className="st-ring" /><circle cx={V.x} cy={V.y} r={164} className="st-ring faint" />
      <rect x={46} y={146} width={140} height={82} rx={18} className="st-card" />
      <rect x={64} y={164} width={30} height={22} rx={6} className="st-bar on" /><rect x={64} y={200} width={76} height={7} rx={3.5} className="st-bar dim" /><rect x={104} y={171} width={62} height={8} rx={4} className="st-bar" />
      <text x={116} y={258} textAnchor="middle" className="st-t">Your wallet</text>
      <path d={`M186 ${V.y}H${V.x - 86}`} pathLength={1} className="st-line draw" style={{ animationDelay: '.15s' }} />
      <rect x={V.x - 86} y={V.y - 82} width={172} height={164} rx={30} className="st-card" />
      <circle cx={V.x} cy={V.y} r={62} className="st-day" />
      {BOLT.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} className="st-bar dim" />)}
      <g className="pop" style={at(V.x, V.y, 0.7)}>
        {[0, 120, 240].map((a) => <path key={a} d={`M${V.x} ${V.y}v-32`} transform={`rotate(${a} ${V.x} ${V.y})`} className="st-line thick" />)}
        <circle cx={V.x} cy={V.y} r={24} className="st-line thick" /><circle cx={V.x} cy={V.y} r={8} className="st-dot on" />
      </g>
      <text x={V.x} y={V.y + 114} textAnchor="middle" className="st-t">Your vault</text>
    </g>
  );
}

/** One scale of dollars a trade: up to the limit a trade passes, past it there is none. */
function Limits() {
  const y = 236, x0 = 70, x1 = 490, lim = 280, chip = (x: number, on: boolean, a: string, b: string) => (
    <g><rect x={x} y={58} width={176} height={74} rx={18} className="st-card" /><circle cx={x + 28} cy={95} r={9} className={`st-dot${on ? ' on' : ''}`} /><text x={x + 48} y={90} className="st-s">{a}</text><text x={x + 48} y={113} className="st-t big">{b}</text></g>
  );
  return (
    <g>
      {chip(56, true, 'Per trade', `$${LIMITS.trade}`)}{chip(328, false, 'A day', `$${LIMITS.day}`)}
      <path d={`M144 132C144 184 ${lim} 170 ${lim} ${y - 12}`} pathLength={1} className="st-line draw" style={{ animationDelay: '.15s' }} />
      <line x1={x0} y1={y} x2={x1} y2={y} className="st-track" /><line x1={x0} y1={y} x2={lim} y2={y} pathLength={1} className="st-ok draw" style={{ animationDelay: '.5s' }} />
      <line x1={x0} y1={y - 9} x2={x0} y2={y + 9} className="st-tick" /><line x1={lim} y1={y - 12} x2={lim} y2={y + 12} className="st-tick on" /><line x1={x1} y1={y - 9} x2={x1} y2={y + 9} className="st-tick" />
      <text x={x0} y={y + 34} textAnchor="middle" className="st-s">$0</text><text x={lim} y={y + 34} textAnchor="middle" className="st-s on">${LIMITS.trade}</text><text x={x1} y={y + 34} textAnchor="middle" className="st-s">${LIMITS.day}</text>
      {[[134, 0.75], [212, 0.85]].map(([x, s]) => <g key={x} className="st-node on pop" style={at(x, y, s)}><circle cx={x} cy={y} r={13} /><path d={`M${x - 5} ${y}l3.6 3.6 6.4-7`} /></g>)}
      <g className="st-node off pop" style={at(392, y, 1)}><circle cx={392} cy={y} r={13} /><path d={`M387 ${y - 5}l10 10m0-10-10 10`} /></g>
    </g>
  );
}

/** Four days of trades, then the pause. */
function Week() {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], w = 56, gap = 10, x0 = (560 - (7 * w + 6 * gap)) / 2, y = 182, H = [34, 52, 26, 44], stop = x0 + 3 * (w + gap) + w + gap / 2;
  return (
    <g>
      {days.map((d, i) => {
        const x = x0 + i * (w + gap), on = i < H.length;
        return (
          <g key={i}>
            <text x={x + w / 2} y={y - 74} textAnchor="middle" className={on ? 'st-t' : 'st-s'}>{d}</text>
            <rect x={x} y={y - 56} width={w} height={112} rx={14} className="st-day" />
            {on ? <rect x={x + 18} y={y + 38 - H[i]} width={w - 36} height={H[i]} rx={6} className="st-bar on rise" style={at(x + 28, y + 38, 0.12 + i * 0.12)} /> : <rect x={x + 18} y={y + 32} width={w - 36} height={6} rx={3} className="st-bar dim" />}
          </g>
        );
      })}
      <g className="st-now pop" style={at(stop, y, 0.8)}>
        <line x1={stop} y1={y - 66} x2={stop} y2={y + 72} />
        <rect x={stop - 50} y={y + 72} width={100} height={40} rx={20} className="st-pill" /><path d={`M${stop - 30} ${y + 85}v14m7-14v14`} className="st-two" /><text x={stop + 10} y={y + 97} textAnchor="middle" className="st-t inv">Paused</text>
      </g>
    </g>
  );
}
