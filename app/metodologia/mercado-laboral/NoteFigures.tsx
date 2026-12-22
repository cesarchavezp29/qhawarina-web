'use client';

import { useState } from 'react';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DFD6', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (en: boolean) => (v: number, d = 1) => en ? (Object.is(+v.toFixed(d), -0) ? 0 : v).toFixed(d).replace('-', '−') : es(v, d);
const es = (v: number, d = 1) => (Object.is(+v.toFixed(d), -0) ? 0 : v).toFixed(d).replace('-', '−').replace('.', ',');   // Peruvian press style: decimal comma
const mLabel = (en: boolean) => (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${(en ? MEN : MES)[m - 1]} ${y}`; };
const qLabel = (en: boolean) => (q: string) => en ? `Q${q.slice(-1)} ${q.slice(0, 4)}` : `trim. ${q.slice(-1)} ${q.slice(0, 4)}`;

function ticks(lo: number, hi: number, n = 4) {
  const raw = (hi - lo) / n || 1, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw)!;
  const out: number[] = [];
  for (let g = Math.ceil(lo / step) * step; g <= hi + 1e-9; g += step) out.push(+g.toFixed(6));
  return out;
}

/* One series, its own axis. Hover shows the value of the period. */
function Panel({ labels, values, title, unit, fmtLabel, refV, refLabel, dec = 1, color = TERRA, height = 170, en = false }:
  { en?: boolean; labels: string[]; values: (number | null)[]; title: string; unit: string; fmtLabel: (s: string) => string;
    refV?: number; refLabel?: string; dec?: number; color?: string; height?: number }) {
  const es = fmt(en);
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
        onPointerLeave={() => setHi(null)} role="img" aria-label={`${title}. ${en ? 'Latest value' : 'Último valor'} ${es(pts[pts.length - 1].v, dec)}`}>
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
function Scatter({ q, xs, ys, title, yUnit, r, en = false }: { en?: boolean; q: string[]; xs: number[]; ys: number[]; title: string; yUnit: string; r: number }) {
  const es = fmt(en);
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
      <p className="text-[12.5px] mb-1" style={{ color: SOFT }}>{yUnit}. {en ? 'Correlation' : 'Correlación'}: {es(r, 2)}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={`${title}. ${en ? 'Correlation' : 'Correlación'} ${es(r, 2)}`}>
        {ticks(y0, y1).map(g => <g key={'y' + g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity={g === 0 ? 0.35 : 0.08} />
          <text x={L - 6} y={y(g) + 4} fontSize="11" fill={SOFT} textAnchor="end">{es(g, Number.isInteger(g) ? 0 : 1)}</text>
        </g>)}
        {ticks(x0, x1).map(g => <text key={'x' + g} x={x(g)} y={H - 18} fontSize="11" fill={SOFT} textAnchor="middle">{es(g, 0)}</text>)}
        <text x={(L + W - R) / 2} y={H - 3} fontSize="11.5" fill={INK} textAnchor="middle">{en ? 'Weekly indicator, average of the quarter' : 'Indicador semanal, promedio del trimestre'}</text>
        <line x1={x(x0)} x2={x(x1)} y1={y(fit(x0))} y2={y(fit(x1))} stroke={INK} strokeOpacity="0.45" strokeWidth="1.5" />
        {xs.map((v, i) => <circle key={i} cx={x(v)} cy={y(ys[i])} r={hi === i ? 7 : 5.5} fill={TERRA} fillOpacity={hi == null || hi === i ? 0.9 : 0.45}
          stroke={PAPER} strokeWidth="2" onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(null)} style={{ cursor: 'pointer' }} />)}
        {hi != null && <text x={Math.min(Math.max(x(xs[hi]), L + 70), W - R - 70)} y={y(ys[hi]) - 12} fontSize="11.5" fontWeight="600" fill={INK} textAnchor="middle">
          {qLabel(en)(q[hi])}: {es(xs[hi], 1)} {en ? 'and' : 'y'} {es(ys[hi], 1)}
        </text>}
      </svg>
    </figure>
  );
}

const NOTE = 'text-[14px] mt-3', GRID = 'grid sm:grid-cols-2 gap-x-12 gap-y-8';

export function InputsFigure({ f, en = false }: { en?: boolean; f: { months: string[]; series: Record<string, (number | null)[]> } }) {
  const p = { labels: f.months, fmtLabel: mLabel(en), en };
  return (
    <div className="my-6" style={{ maxWidth: 1200 }}>
      <div className={GRID}>
        <Panel {...p} values={f.series.payroll} title={en ? 'Formal private employment' : 'Empleo formal privado'} unit={en ? 'Change in one year, %' : 'Variación en un año, %'} refV={0} />
        <Panel {...p} values={f.series.hiring} title={en ? 'Hiring plans of firms' : 'Planes de contratación de las empresas'} unit={en ? 'Index. Above 50, more firms expect to hire' : 'Índice. Por encima de 50, más empresas esperan contratar'} refV={50} refLabel="50" />
        <Panel {...p} values={f.series.unemp} title={en ? 'Unemployment in Lima' : 'Desempleo en Lima'} unit={en ? '% of the labour force, average of three months' : '% de quienes trabajan o buscan trabajo, promedio de tres meses'} />
        <Panel {...p} values={f.series.adequate} title={en ? 'Adequate employment in Lima' : 'Empleo adecuado en Lima'} unit={en ? 'Change in one year, %, average of three months' : 'Variación en un año, %, promedio de tres meses'} refV={0} />
      </div>
      <p className={NOTE} style={{ color: SOFT }}>{en ? 'Source: BCRP, with data from INEI and the electronic payroll. Each chart has its own scale.' : 'Fuente: BCRP, con datos del INEI y de la planilla electrónica. Cada gráfico tiene su propia escala.'}</p>
    </div>
  );
}

export function ValidationFigure({ f, en = false }: { en?: boolean; f: { quarters: string[]; ix: number[]; emp_rest_yoy: number[]; emprate_nat_yoy_pp: number[]; u_rest_yoy_pp: number[]; u_nat_yoy_pp: number[]; r_emp_rest: number; r_emprate_nat: number; r_u_rest: number; r_u_nat: number } }) {
  const p = { q: f.quarters, xs: f.ix, en }, pp = en ? 'Change in one year, percentage points' : 'Variación en un año, puntos porcentuales';
  return (
    <div className="my-6" style={{ maxWidth: 1200 }}>
      <div className={GRID}>
        <Scatter {...p} ys={f.emp_rest_yoy} r={f.r_emp_rest} title={en ? 'People with a job outside Lima' : 'Personas con empleo fuera de Lima'} yUnit={en ? 'Change in one year, %' : 'Variación en un año, %'} />
        <Scatter {...p} ys={f.emprate_nat_yoy_pp} r={f.r_emprate_nat} title={en ? 'Share of people with a job, whole country' : 'Parte de la población con empleo, todo el país'} yUnit={pp} />
        <Scatter {...p} ys={f.u_rest_yoy_pp} r={f.r_u_rest} title={en ? 'Unemployment outside Lima' : 'Desempleo fuera de Lima'} yUnit={pp} />
        <Scatter {...p} ys={f.u_nat_yoy_pp} r={f.r_u_nat} title={en ? 'Unemployment, whole country' : 'Desempleo, todo el país'} yUnit={pp} />
      </div>
      <p className={NOTE} style={{ color: SOFT }}>{en ? 'Each point is a quarter, from the first of 2023 to the third of 2026. The grey line is the one that best fits the points. The indicator uses unemployment and adequate employment in Lima from this survey, never the figures for the rest of the country. Source: INEI, National Employment Survey (EPEN).'
        : 'Cada punto es un trimestre, del primero de 2023 al tercero de 2026. La línea gris es la que mejor se ajusta a los puntos. El indicador usa de esta encuesta el desempleo y el empleo adecuado de Lima, nunca las cifras del resto del país. Fuente: INEI, Encuesta Permanente de Empleo Nacional (EPEN).'}</p>
    </div>
  );
}

/* How much a reading changes with the weeks: typical change and the change that nine of every ten readings do not exceed. */
type Rev = { ages: number[]; median: number[]; p90: number[] };
function RevisionLines({ f, en, W, H }: { f: Rev; en: boolean; W: number; H: number }) {
  const n = fmt(en), L = 34, R = 14, T = 12, B = 40, top = 9, last = f.ages[f.ages.length - 1];
  const x = (a: number) => L + (a / last) * (W - L - R), y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = (v: number[]) => v.map((q, i) => `${i ? 'L' : 'M'}${x(f.ages[i]).toFixed(1)},${y(q).toFixed(1)}`).join(' ');
  const [hi, setHi] = useState<number | null>(null);
  return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" role="img" aria-label={en ? 'Change of the readings by weeks since publication' : 'Cambio de las lecturas según las semanas desde su publicación'}
        onPointerMove={e => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); setHi(Math.max(0, Math.min(last, Math.round((((e.clientX - r.left) / r.width) * W - L) / (W - L - R) * last)))); }} onPointerLeave={() => setHi(null)}>
        {[0, 2, 4, 6, 8].map(g => <g key={g}><line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity={g ? 0.08 : 0.4} /><text x={L - 7} y={y(g) + 4} fontSize="11" fill={SOFT} textAnchor="end">{g}</text></g>)}
        {[0, 4, 8, 12, 16, 20].map(g => <text key={g} x={x(g)} y={H - 22} fontSize="11" fill={SOFT} textAnchor="middle">{g}</text>)}
        <text x={(L + W - R) / 2} y={H - 5} fontSize="11.5" fill={INK} textAnchor="middle">{en ? 'Weeks since the reading was published' : 'Semanas desde que se publicó la lectura'}</text>
        <path d={path(f.p90)} fill="none" stroke={INK} strokeWidth="2" /><path d={path(f.median)} fill="none" stroke={TERRA} strokeWidth="2.5" />
        {hi != null && <g><circle cx={x(hi)} cy={y(f.p90[hi])} r="4" fill={INK} /><circle cx={x(hi)} cy={y(f.median[hi])} r="4" fill={TERRA} />
          <text x={W - R} y={T + 8} fontSize="12" fontWeight="600" fill={INK} textAnchor="end">{en ? `Week ${hi}: ${n(f.median[hi])} and ${n(f.p90[hi])} points` : `Semana ${hi}: ${n(f.median[hi])} y ${n(f.p90[hi])} puntos`}</text></g>}
      </svg>
  );
}

export function RevisionsFigure({ f, en = false }: { en?: boolean; f: Rev }) {
  return (
    <div className="my-6" style={{ maxWidth: 1200 }}>
      <div className="sm:hidden"><RevisionLines f={f} en={en} W={360} H={230} /></div>
      <div className="hidden sm:block"><RevisionLines f={f} en={en} W={900} H={300} /></div>
      <div className="flex flex-wrap gap-x-8 gap-y-1 justify-center text-[14px] mt-1">
        <span><i className="inline-block align-middle mr-2" style={{ width: 22, height: 3, background: TERRA }} />{en ? 'Typical change' : 'Cambio típico'}</span>
        <span><i className="inline-block align-middle mr-2" style={{ width: 22, height: 3, background: INK }} />{en ? 'Nine of every ten readings change less than this' : 'Nueve de cada diez lecturas cambian menos que esto'}</span>
      </div>
      <p className={NOTE} style={{ color: SOFT }}>{en ? 'Points of the indicator. Weekly readings from July 2023, calculated again with what had been published on each date and compared with the reading 26 weeks later.' : 'Puntos del indicador. Lecturas semanales desde julio de 2023, calculadas otra vez con lo que se había publicado en cada fecha y comparadas con la lectura de 26 semanas después.'}</p>
    </div>
  );
}
