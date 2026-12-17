'use client';

import { useState, type ReactNode } from 'react';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', GREY = '#9A968C', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const es = (v: number, d = 1) => (Object.is(+v.toFixed(d), -0) ? 0 : v).toFixed(d).replace('-', '−').replace('.', ',');   // decimal comma
const mLabel = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MES[m - 1]} ${y}`; };
const qLabel = (q: string) => `trim. ${q.slice(-1)} ${q.slice(0, 4)}`;

function ticks(lo: number, hi: number, n = 4) {
  const raw = (hi - lo) / n || 1, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw)!;
  const out: number[] = [];
  for (let g = Math.ceil(lo / step) * step; g <= hi + 1e-9; g += step) out.push(+g.toFixed(6));
  return out;
}

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-[13px] tracking-[0.1em] uppercase font-bold mb-3" style={{ color: TERRA, fontFamily: SERIF }}>{children}</p>;
}
function Note({ children }: { children: ReactNode }) {
  return <p className="text-[13px] mt-3" style={{ color: SOFT }}>{children}</p>;
}
function Key({ items }: { items: { c: string; t: string; kind?: 'dot' | 'line' | 'band' }[] }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-[12.5px]" style={{ color: SOFT }}>
      {items.map(it => <span key={it.t} className="inline-flex items-center gap-1.5">
        {it.kind === 'line' ? <span style={{ width: 16, height: 2, background: it.c, display: 'inline-block' }} />
          : it.kind === 'band' ? <span style={{ width: 14, height: 10, background: it.c, opacity: 0.2, display: 'inline-block' }} />
          : <span style={{ width: 9, height: 9, borderRadius: 9, background: it.c, display: 'inline-block' }} />}
        {it.t}</span>)}
    </div>
  );
}

/* A series over time with an optional 95% band and optional raw points. Hover shows the period. */
function Series({ labels, values, lo, hi, raw, title, unit, fmtLabel, height = 200, color = TERRA }:
  { labels: string[]; values: number[]; lo?: number[]; hi?: number[]; raw?: number[]; title: string; unit: string;
    fmtLabel: (s: string) => string; height?: number; color?: string }) {
  const [h, setH] = useState<number | null>(null);
  const W = 640, H = height, L = 6, R = 40, T = 18, B = 22;
  const all = values.concat(lo ?? [], hi ?? [], raw ?? []);
  let y0 = Math.min(...all), y1 = Math.max(...all); const pad = (y1 - y0) * 0.06 || 1; y0 -= pad; y1 += pad;
  const x = (i: number) => L + (i / (labels.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const band = lo && hi ? lo.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ') + ' '
    + hi.map((v, i) => [i, v] as const).reverse().map(([i, v]) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ') + ' Z' : null;
  const cur = h ?? values.length - 1;
  return (
    <figure className="m-0">
      <p className="text-[14.5px] font-semibold mb-0" style={{ color: INK }}>{title}</p>
      <p className="text-[12.5px] mb-1" style={{ color: SOFT }}>{unit}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" style={{ cursor: 'crosshair' }}
        onPointerMove={e => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); const i = Math.round((((e.clientX - r.left) / r.width) * W - L) / (W - L - R) * (labels.length - 1)); setH(Math.max(0, Math.min(labels.length - 1, i))); }}
        onPointerLeave={() => setH(null)} role="img" aria-label={`${title}. Último valor ${es(values[values.length - 1])}`}>
        {ticks(y0, y1).map(g => <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity="0.08" />
          <text x={W - R + 6} y={y(g) + 4} fontSize="11" fill={SOFT}>{es(g, 0)}</text>
        </g>)}
        {band && <path d={band} fill={color} fillOpacity="0.15" />}
        {raw && raw.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="1.8" fill={GREY} fillOpacity="0.7" />)}
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        <line x1={x(cur)} x2={x(cur)} y1={T} y2={H - B} stroke={INK} strokeOpacity="0.15" />
        <circle cx={x(cur)} cy={y(values[cur])} r="4" fill={color} stroke={PAPER} strokeWidth="2" />
        <text x={Math.min(Math.max(x(cur), L + 90), W - R - 90)} y={T - 5} fontSize="11.5" fontWeight="600" fill={INK} textAnchor="middle">
          {fmtLabel(labels[cur])}: {es(values[cur])}%{lo && hi ? ` (${es(lo[cur])} a ${es(hi[cur])})` : ''}{raw ? `, medido ${es(raw[cur])}` : ''}
        </text>
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeOpacity="0.4" />
        <text x={L} y={H - 6} fontSize="11" fill={SOFT}>{fmtLabel(labels[0])}</text>
        <text x={W - R} y={H - 6} fontSize="11" fill={SOFT} textAnchor="end">{fmtLabel(labels[labels.length - 1])}</text>
      </svg>
    </figure>
  );
}

/* Points against the 45-degree line: on the line, the estimate equals the measurement. */
function Scatter45({ xs, ys, names, title, xLabel, yLabel, r, small = false }:
  { xs: number[]; ys: number[]; names: string[]; title: string; xLabel: string; yLabel: string; r?: number; small?: boolean }) {
  const [h, setH] = useState<number | null>(null);
  const W = 360, H = 300, L = 40, R = 12, T = 18, B = 36;
  const all = xs.concat(ys); const lo0 = Math.min(...all), hi0 = Math.max(...all), p = (hi0 - lo0) * 0.06 || 1;
  const v0 = Math.max(0, lo0 - p), v1 = hi0 + p;
  const x = (v: number) => L + (v - v0) / (v1 - v0) * (W - L - R);
  const y = (v: number) => T + (1 - (v - v0) / (v1 - v0)) * (H - T - B);
  return (
    <figure className="m-0">
      <p className="text-[14.5px] font-semibold mb-0" style={{ color: INK }}>{title}</p>
      <p className="text-[12.5px] mb-1" style={{ color: SOFT }}>{yLabel}, % de la población{r != null ? `. Correlación: ${es(r, 2)}` : ''}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={title}>
        {ticks(v0, v1).map(g => <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity="0.08" />
          <text x={L - 6} y={y(g) + 4} fontSize="11" fill={SOFT} textAnchor="end">{es(g, 0)}</text>
          <text x={x(g)} y={H - 20} fontSize="11" fill={SOFT} textAnchor="middle">{es(g, 0)}</text>
        </g>)}
        <line x1={x(v0)} y1={y(v0)} x2={x(v1)} y2={y(v1)} stroke={INK} strokeOpacity="0.45" strokeDasharray="4 4" />
        <text x={(L + W - R) / 2} y={H - 4} fontSize="11.5" fill={INK} textAnchor="middle">{xLabel}, %</text>
        {xs.map((v, i) => <circle key={i} cx={x(v)} cy={y(ys[i])} r={small ? (h === i ? 5 : 3) : (h === i ? 7 : 5.5)} fill={TERRA}
          fillOpacity={small ? (h === i ? 1 : 0.45) : (h == null || h === i ? 0.9 : 0.45)} stroke={small ? 'none' : PAPER} strokeWidth="2"
          onPointerEnter={() => setH(i)} onPointerLeave={() => setH(null)} style={{ cursor: 'pointer' }} />)}
        {h != null && <text x={Math.min(Math.max(x(xs[h]), L + 80), W - R - 80)} y={Math.max(y(ys[h]) - 12, T + 8)} fontSize="11.5" fontWeight="600" fill={INK} textAnchor="middle">
          {names[h]}: {es(xs[h])} y {es(ys[h])}
        </text>}
      </svg>
    </figure>
  );
}

/* One row per year: official rate and the estimates, on a common horizontal scale. */
function YearDots({ rows, series, title }: { rows: Record<string, any>[]; series: { k: string; c: string; t: string }[]; title: string }) {
  const [h, setH] = useState<number | null>(null);
  const W = 640, row = 30, T = 8, L = 52, R = 16, H = T + rows.length * row + 26;
  const vals = rows.flatMap(r => series.map(s => r[s.k]).filter((v): v is number => v != null));
  const v0 = Math.floor(Math.min(...vals) - 1), v1 = Math.ceil(Math.max(...vals) + 1);
  const x = (v: number) => L + (v - v0) / (v1 - v0) * (W - L - R);
  return (
    <figure className="m-0">
      <p className="text-[14.5px] font-semibold mb-1" style={{ color: INK }}>{title}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={title}>
        {ticks(v0, v1, 6).map(g => <g key={g}>
          <line x1={x(g)} x2={x(g)} y1={T} y2={H - 22} stroke={INK} strokeOpacity="0.08" />
          <text x={x(g)} y={H - 6} fontSize="11" fill={SOFT} textAnchor="middle">{es(g, 0)}</text>
        </g>)}
        {rows.map((r, i) => {
          const yy = T + i * row + row / 2; const vs = series.map(s => r[s.k]).filter((v): v is number => v != null);
          return <g key={r.year} onPointerEnter={() => setH(i)} onPointerLeave={() => setH(null)}>
            <rect x={0} y={yy - row / 2} width={W} height={row} fill={h === i ? INK : 'transparent'} fillOpacity="0.04" />
            <text x={L - 10} y={yy + 4} fontSize="12" fill={INK} textAnchor="end">{r.year}</text>
            <line x1={x(Math.min(...vs))} x2={x(Math.max(...vs))} y1={yy} y2={yy} stroke={INK} strokeOpacity="0.2" />
            {series.map(s => r[s.k] != null && <circle key={s.k} cx={x(r[s.k])} cy={yy} r="5.5" fill={s.c} stroke={PAPER} strokeWidth="1.5" />)}
          </g>;
        })}
      </svg>
      <p className="text-[12.5px] min-h-[18px]" style={{ color: INK }}>
        {h != null ? `${rows[h].year}: ` + series.filter(s => rows[h][s.k] != null).map(s => `${s.t.toLowerCase()} ${es(rows[h][s.k])}%`).join(', ') : ' '}
      </p>
      <Key items={series.map(s => ({ c: s.c, t: s.t }))} />
    </figure>
  );
}

export function MedicionFigure({ f }: { f: any }) {
  return (
    <div className="my-8">
      <Kicker>La pobreza medida con la ENAHO</Kicker>
      <div className="grid gap-y-6">
        <Series labels={f.years} values={f.annual} fmtLabel={s => s} title="Cada año" unit="% de la población. Coincide con la cifra oficial del INEI" height={180} />
        <Series labels={f.quarters} values={f.quarterly} lo={f.quarterly_lo} hi={f.quarterly_hi} fmtLabel={qLabel} title="Cada trimestre" unit="% de la población, hogares entrevistados en el trimestre, con su margen de error de 95%" height={200} />
      </div>
      <Key items={[{ c: TERRA, t: 'Pobreza medida', kind: 'line' }, { c: TERRA, t: 'Margen de error (95%)', kind: 'band' }]} />
      <Note>Fuente: INEI, ENAHO, módulo de resumen (sumaria). Elaboración Qhawarina. Las cifras trimestrales no son oficiales.</Note>
    </div>
  );
}

export function MargenFigure({ f }: { f: any }) {
  const [h, setH] = useState<number | null>(null);
  const rows = f.departments as { name: string; rate: number; lo: number; hi: number; households: number }[];
  const W = 640, row = 19, T = 6, L = 118, R = 16, H = T + rows.length * row + 26;
  const v1 = Math.ceil(Math.max(...rows.map(r => r.hi)) / 10) * 10;
  const x = (v: number) => L + Math.max(v, 0) / v1 * (W - L - R);
  return (
    <div className="my-8">
      <Kicker>Pobreza por departamento en {f.year}, con su margen de error</Kicker>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={`Pobreza por departamento en ${f.year}`}>
        {ticks(0, v1, 5).map(g => <g key={g}>
          <line x1={x(g)} x2={x(g)} y1={T} y2={H - 22} stroke={INK} strokeOpacity="0.08" />
          <text x={x(g)} y={H - 6} fontSize="11" fill={SOFT} textAnchor="middle">{es(g, 0)}</text>
        </g>)}
        <line x1={x(f.national.rate)} x2={x(f.national.rate)} y1={T} y2={H - 22} stroke={INK} strokeOpacity="0.5" strokeDasharray="4 4" />
        {rows.map((r, i) => { const yy = T + i * row + row / 2; return (
          <g key={r.name} onPointerEnter={() => setH(i)} onPointerLeave={() => setH(null)}>
            <rect x={0} y={yy - row / 2} width={W} height={row} fill={h === i ? INK : 'transparent'} fillOpacity="0.05" />
            <text x={L - 8} y={yy + 4} fontSize="11.5" fill={INK} textAnchor="end">{r.name}</text>
            <line x1={x(r.lo)} x2={x(r.hi)} y1={yy} y2={yy} stroke={TERRA} strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
            <circle cx={x(r.rate)} cy={yy} r="4" fill={TERRA} stroke={PAPER} strokeWidth="1.5" />
          </g>); })}
      </svg>
      <p className="text-[12.5px] min-h-[18px]" style={{ color: INK }}>
        {h != null ? `${rows[h].name}: ${es(rows[h].rate)}%, entre ${es(Math.max(rows[h].lo, 0))} y ${es(rows[h].hi)} con 95% de confianza (${rows[h].households.toLocaleString('de-DE')} hogares entrevistados)` : ' '}
      </p>
      <Key items={[{ c: TERRA, t: 'Pobreza medida' }, { c: TERRA, t: 'Margen de error (95%)', kind: 'band' }, { c: INK, t: `Nacional: ${es(f.national.rate)}%`, kind: 'line' }]} />
      <Note>Margen de error promedio con 95% de confianza: {es(f.half_width.year)} puntos para el país en un año, {es(f.half_width.quarter)} para un trimestre, {es(f.half_width.month)} para un mes y {es(f.half_width.department)} para un departamento en un año. Fuente: INEI, ENAHO. Elaboración Qhawarina.</Note>
    </div>
  );
}

export function MensualFigure({ f }: { f: any }) {
  return (
    <div className="my-8">
      <Kicker>La pobreza de cada mes</Kicker>
      <Series labels={f.months} values={f.smoothed} lo={f.lo} hi={f.hi} raw={f.measured} fmtLabel={mLabel} title="Pobreza mensual, 2010–2025" unit="% de la población" height={240} />
      <Key items={[{ c: TERRA, t: 'Pobreza mensual suavizada', kind: 'line' }, { c: TERRA, t: 'Margen de error (95%)', kind: 'band' }, { c: GREY, t: 'Medición de cada mes' }]} />
      <Note>Los doce meses de cada año, ponderados por la población que representan, dan la cifra oficial del INEI. Las cifras mensuales no son oficiales. Fuente: INEI, ENAHO. Elaboración Qhawarina.</Note>
    </div>
  );
}

export function PronosticoFigure({ f }: { f: any }) {
  const rows = f.years.map((y: string, i: number) => ({ year: y, official: f.official[i], forecast: f.forecast[i], previous: f.previous[i] }));
  return (
    <div className="my-8">
      <Kicker>La estimación del cierre del año frente a la cifra oficial</Kicker>
      <div className="grid gap-y-8">
        <div className="max-w-[420px]"><Scatter45 xs={f.official} ys={f.forecast} names={f.years} title="Estimación y cifra oficial" xLabel="Cifra oficial del INEI" yLabel="Estimación de Qhawarina" /></div>
        <YearDots rows={rows} title="Año por año" series={[{ k: 'official', c: INK, t: 'Cifra oficial' }, { k: 'forecast', c: TERRA, t: 'Estimación' }, { k: 'previous', c: GREY, t: 'Cifra del año anterior' }]} />
      </div>
      <Note>Cada estimación usa un modelo ajustado con los años anteriores y el PBI y la inflación del año que estima. Sobre la línea punteada, la estimación es igual a la cifra oficial. Error típico: {es(f.rmse_model, 2)} puntos, frente a {es(f.rmse_previous, 2)} de repetir la cifra del año anterior. Sin 2020 ni 2021. Fuente: INEI, BCRP. Elaboración Qhawarina.</Note>
    </div>
  );
}

export function EncuestaFigure({ f }: { f: any }) {
  return (
    <div className="my-8">
      <Kicker>Prueba con los hogares ya entrevistados (no publicada)</Kicker>
      <YearDots rows={f.rows} title="Estimación con los hogares de enero a junio frente a la cifra oficial" series={[
        { k: 'official', c: INK, t: 'Cifra oficial' }, { k: 'annual_weights', c: TERRA, t: 'Con factores anuales' },
        { k: 'quarterly_weights', c: '#D9A441', t: 'Con factores trimestrales' }, { k: 'previous', c: GREY, t: 'Cifra del año anterior' }]} />
      <Note>Cada estimación usa la versión trimestral de la ENAHO de enero a junio y un modelo entrenado con el año anterior. Ninguna de las dos versiones acierta más que repetir la cifra del año anterior. Fuente: INEI, ENAHO. Elaboración Qhawarina.</Note>
    </div>
  );
}

export function DistritosFigure({ f }: { f: any }) {
  const names = f.survey.map((_: number, i: number) => `${f.households[i]} hogares`);
  return (
    <div className="my-8">
      <Kicker>El modelo distrital frente a la encuesta</Kicker>
      <div className="max-w-[420px]">
        <Scatter45 xs={f.survey} ys={f.model} names={names} small r={f.r} title="Distritos con al menos 60 hogares entrevistados" xLabel="Pobreza medida por la ENAHO" yLabel="Estimación del modelo" />
      </div>
      <Note>Cada punto es un distrito, estimado sin usar sus propios datos. Sobre la línea punteada, la estimación es igual a la medición. Error típico: {es(f.rmse)} puntos. La medición de la encuesta tiene en estos distritos un error típico de unos {es(f.noise)} puntos, y si ambos errores son independientes el del modelo sería de {es(f.model_error)}. Fuente: INEI, ENAHO 2022–2025, mapa de pobreza distrital y PNUD. Elaboración Qhawarina.</Note>
    </div>
  );
}
