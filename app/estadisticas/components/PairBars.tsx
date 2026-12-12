import { num } from '../../lib/fmt';

/* Official figure next to Qhawarina's estimate, period by period. Ink = official, terracotta = estimate.
   Plain SVG with the value written on each bar, so it reads without hovering. Bars start from a common zero. */
export interface Pair { label: string; official: number | null; estimate: number | null; pending?: boolean }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E';

export default function PairBars({ rows, en, dec = 1, aria }: { rows: Pair[]; en: boolean; dec?: number; aria: string }) {
  const W = 860, H = 300, L = 6, R = 6, T = 30, B = 46;
  const vals = rows.flatMap(r => [r.official, r.estimate]).filter((v): v is number => v != null);
  const hi = Math.max(...vals, 0), lo = Math.min(...vals, 0);
  const y = (v: number) => T + ((hi - v) / (hi - lo || 1)) * (H - T - B);
  const gw = (W - L - R) / rows.length, bw = Math.min(26, gw * 0.36);
  const bar = (v: number, x: number, fill: string, key: string, faded = false) => (
    <g key={key}>
      <rect x={x} width={bw} y={Math.min(y(v), y(0))} height={Math.max(Math.abs(y(v) - y(0)), 1)} fill={fill} opacity={faded ? 0.55 : 1} rx="2" />
      <text x={x + bw / 2} y={v >= 0 ? y(v) - 5 : y(v) + 13} fontSize="11.5" fontWeight="700" fill={INK} textAnchor="middle">{num(en, v, dec)}</text>
    </g>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-1 text-[14px]">
        <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: INK }} />{en ? 'Official (INEI)' : 'Oficial (INEI)'}</span>
        <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TERRA }} />{en ? 'Qhawarina estimate' : 'Estimación de Qhawarina'}</span>
        <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ maxWidth: W }} role="img" aria-label={aria}>
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke={INK} strokeOpacity="0.45" />
        {rows.map((r, i) => {
          const cx = L + i * gw + gw / 2;
          return (
            <g key={r.label}>
              {r.official != null && bar(r.official, cx - bw - 1.5, INK, `o${i}`)}
              {r.estimate != null && bar(r.estimate, r.official != null ? cx + 1.5 : cx - bw / 2, TERRA, `e${i}`)}
              <text x={cx} y={H - 26} fontSize="12" fill={SOFT} textAnchor="middle">{r.label}</text>
              {r.pending && <text x={cx} y={H - 10} fontSize="11" fill={TERRA} textAnchor="middle">{en ? 'no official figure yet' : 'aún sin cifra oficial'}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
