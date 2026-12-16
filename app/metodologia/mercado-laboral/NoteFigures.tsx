'use client';

import { useState } from 'react';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DFD6', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const es = (v: number, d = 1) => (Object.is(+v.toFixed(d), -0) ? 0 : v).toFixed(d).replace('-', '−').replace('.', ',');   // Peruvian press style: decimal comma
const mLabel = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MES[m - 1]} ${y}`; };
const qLabel = (q: string) => `trim. ${q.slice(-1)} ${q.slice(0, 4)}`;

function ticks(lo: number, hi: number, n = 4) {
  const raw = (hi - lo) / n || 1, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw)!;
  const out: number[] = [];
  for (let g = Math.ceil(lo / step) * step; g <= hi + 1e-9; g += step) out.push(+g.toFixed(6));
  return out;
}

/* One series, its own axis. Hover shows the value of the period. */
function Panel({ labels, values, title, unit, fmtLabel, refV, refLabel, dec = 1, color = TERRA, height = 170 }:
  { labels: string[]; values: (number | null)[]; title: string; unit: string; fmtLabel: (s: string) => string;
    refV?: number; refLabel?: string; dec?: number; color?: string; height?: number }) {
  const [hi, setHi] = useState<number | null>(null);
  const W = 360, H = height, L = 6, R = 44, T = 14, B = 22;
  const pts = values.map((v, i) => ({ i, v })).filter(p => p.v != null) as { i: number; v: number }[];
  const vs = pts.map(p => p.v).concat(refV != null ? [refV] : []);
  let lo = Math.min(...vs), hiV = Math.max(...vs); const pad = (hiV - lo) * 0.1 || 1; lo -= pad; hiV += pad;
  const x = (i: number) => L + (i / (labels.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hiV - lo)) * (H - T - B);
  const d = pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const cur = hi != null ? pts.reduce((a, p) => Math.abs(p.i - hi) < Math.abs(a.i - hi) ? p : a) : pts[pts.length - 1];
  return (
    <figure className="m-0">
      <p className="text-[14.5px] font-semibold mb-0" style={{ color: INK }}>{title}</p>
      <p className="text-[12.5px] mb-1" style={{ color: SOFT }}>{unit}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" style={{ cursor: 'crosshair' }}
        onPointerMove={e => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); setHi(Math.round((((e.clientX - r.left) / r.width) * W - L) / (W - L - R) * (labels.length - 1))); }}
        onPointerLeave={() => setHi(null)} role="img" aria-label={`${title}. Último valor ${es(pts[pts.length - 1].v, dec)}`}>
        {ticks(lo, hiV).map(g => <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity="0.08" />
          <text x={W - R + 6} y={y(g) + 4} fontSize="11" fill={SOFT}>{es(g, Number.isInteger(g) ? 0 : 1)}</text>
        </g>)}
        {refV != null && <g>
          <line x1={L} x2={W - R} y1={y(refV)} y2={y(refV)} stroke={INK} strokeOpacity="0.5" strokeDasharray="4 4" />
          {refLabel && <text x={L + 2} y={y(refV) - 4} fontSize="10.5" fill={SOFT}>{refLabel}</text>}
        </g>}
        <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        <circle cx={x(cur.i)} cy={y(cur.v)} r="4" fill={color} stroke={PAPER} strokeWidth="2" />
        <text x={Math.min(Math.max(x(cur.i), L + 40), W - R - 40)} y={T - 2} fontSize="11.5" fontWeight="600" fill={INK} textAnchor="middle">
          {fmtLabel(labels[cur.i])}: {es(cur.v, dec)}
        </text>
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeOpacity="0.4" />
        <text x={L} y={H - 6} fontSize="11" fill={SOFT}>{fmtLabel(labels[0])}</text>
        <text x={W - R} y={H - 6} fontSize="11" fill={SOFT} textAnchor="end">{fmtLabel(labels[labels.length - 1])}</text>
      </svg>
    </figure>
  );
}

/* Quarterly ISML (horizontal) against an EPEN measure (vertical), with the least-squares line. */
function Scatter({ q, xs, ys, title, yUnit, r }: { q: string[]; xs: number[]; ys: number[]; title: string; yUnit: string; r: number }) {
  const [hi, setHi] = useState<number | null>(null);
  const W = 360, H = 260, L = 40, R = 12, T = 14, B = 34;
  const pad = (a: number[]) => { const lo = Math.min(...a), h = Math.max(...a), p = (h - lo) * 0.08; return [lo - p, h + p]; };
  const [x0, x1] = pad(xs), [y0, y1] = pad(ys);
  const x = (v: number) => L + (v - x0) / (x1 - x0) * (W - L - R);
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  const b = xs.reduce((a, v, i) => a + (v - mx) * (ys[i] - my), 0) / xs.reduce((a, v) => a + (v - mx) ** 2, 0);
  const fit = (v: number) => my + b * (v - mx);
  return (
    <figure className="m-0">
      <p className="text-[14.5px] font-semibold mb-0" style={{ color: INK }}>{title}</p>
      <p className="text-[12.5px] mb-1" style={{ color: SOFT }}>{yUnit}. Correlación: {es(r, 2)}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={`${title}. Correlación ${es(r, 2)}`}>
        {ticks(y0, y1).map(g => <g key={'y' + g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity={g === 0 ? 0.35 : 0.08} />
          <text x={L - 6} y={y(g) + 4} fontSize="11" fill={SOFT} textAnchor="end">{es(g, Number.isInteger(g) ? 0 : 1)}</text>
        </g>)}
        {ticks(x0, x1).map(g => <text key={'x' + g} x={x(g)} y={H - 18} fontSize="11" fill={SOFT} textAnchor="middle">{es(g, 0)}</text>)}
        <text x={(L + W - R) / 2} y={H - 3} fontSize="11.5" fill={INK} textAnchor="middle">Indicador semanal, promedio del trimestre</text>
        <line x1={x(x0)} x2={x(x1)} y1={y(fit(x0))} y2={y(fit(x1))} stroke={INK} strokeOpacity="0.45" strokeWidth="1.5" />
        {xs.map((v, i) => <circle key={i} cx={x(v)} cy={y(ys[i])} r={hi === i ? 7 : 5.5} fill={TERRA} fillOpacity={hi == null || hi === i ? 0.9 : 0.45}
          stroke={PAPER} strokeWidth="2" onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(null)} style={{ cursor: 'pointer' }} />)}
        {hi != null && <text x={Math.min(Math.max(x(xs[hi]), L + 70), W - R - 70)} y={y(ys[hi]) - 12} fontSize="11.5" fontWeight="600" fill={INK} textAnchor="middle">
          {qLabel(q[hi])}: {es(xs[hi], 1)} y {es(ys[hi], 1)}
        </text>}
      </svg>
    </figure>
  );
}

export function InputsFigure({ f }: { f: { months: string[]; series: Record<string, (number | null)[]> } }) {
  return (
    <div className="my-8">
      <p className="text-[13px] tracking-[0.1em] uppercase font-bold mb-3" style={{ color: TERRA, fontFamily: SERIF }}>Las cuatro series oficiales, mes a mes</p>
      <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
        <Panel labels={f.months} values={f.series.hiring} fmtLabel={mLabel} title="Expectativas de contratación" unit="Índice de la encuesta del BCRP; por encima de 50, más empresas esperan contratar" refV={50} refLabel="50" />
        <Panel labels={f.months} values={f.series.payroll} fmtLabel={mLabel} title="Empleo formal privado" unit="Variación anual, %" refV={0} />
        <Panel labels={f.months} values={f.series.unemp} fmtLabel={mLabel} title="Desempleo en Lima" unit="% de la fuerza laboral, trimestre móvil" />
        <Panel labels={f.months} values={f.series.adequate} fmtLabel={mLabel} title="Empleo adecuado en Lima" unit="Variación anual, %, trimestre móvil" refV={0} />
      </div>
      <p className="text-[13px] mt-3" style={{ color: SOFT }}>Fuente: BCRP, con datos del INEI y de la planilla electrónica. Cada panel tiene su propia escala. El último mes de cada serie es el último publicado.</p>
    </div>
  );
}

export function ValidationFigure({ f }: { f: { quarters: string[]; ix: number[]; emp_rest_yoy: number[]; emprate_nat_yoy_pp: number[]; r_emp_rest: number; r_emprate_nat: number } }) {
  return (
    <div className="my-8">
      <p className="text-[13px] tracking-[0.1em] uppercase font-bold mb-3" style={{ color: TERRA, fontFamily: SERIF }}>El indicador frente al empleo nacional de la EPEN</p>
      <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
        <Scatter q={f.quarters} xs={f.ix} ys={f.emp_rest_yoy} r={f.r_emp_rest} title="Personas con empleo fuera de Lima" yUnit="Variación anual, %" />
        <Scatter q={f.quarters} xs={f.ix} ys={f.emprate_nat_yoy_pp} r={f.r_emprate_nat} title="Tasa de empleo nacional" yUnit="Variación anual, puntos porcentuales" />
      </div>
      <p className="text-[13px] mt-3 mb-6" style={{ color: SOFT }}>Cada punto es un trimestre, del primero de 2023 al tercero de 2026. La línea gris es la recta que mejor se ajusta a los puntos. Ninguna cifra de esta encuesta entra en el cálculo del indicador. Fuente: INEI, Encuesta Permanente de Empleo Nacional.</p>
      <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
        <Panel labels={f.quarters} values={f.ix} fmtLabel={qLabel} title="Indicador semanal" unit="Promedio del trimestre; 2023–2025 = 100" refV={100} refLabel="100" />
        <Panel labels={f.quarters} values={f.emp_rest_yoy} fmtLabel={qLabel} title="Personas con empleo fuera de Lima" unit="Variación anual, %" refV={0} color={INK} />
      </div>
      <p className="text-[13px] mt-3" style={{ color: SOFT }}>Los dos paneles cubren los mismos trimestres, cada uno con su propia escala.</p>
    </div>
  );
}
