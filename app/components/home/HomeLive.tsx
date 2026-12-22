'use client';

/* The moving parts of the home page: charts that answer the cursor, stories that rotate,
   a price picker and a map of Peru. All data arrive as props from the daily edition file. */
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { num, loc } from '../../lib/fmt';
import SeaLoop from './SeaLoop';

export type L10n = { es: string; en: string };
export interface Point { d: string; v: number }
export interface Story {
  topic: string; key: string; kicker: L10n; headline: L10n; summary: L10n; big: string; big_label: L10n;
  href: string; link: L10n; source: L10n; chart: { unit: string; label: L10n; points: Point[]; bars?: boolean; dec?: number; pre?: string; suf?: string; estimate_from?: string }; box?: DengueBox;
}
export interface BasketItem { id: string; name: L10n; price: number; change_30d: number; change_1y?: number | null; points: Point[]; subs?: string[] }
export interface DengueDept { name: string; incidence_recent: number; cases_recent: number; cases_year: number; spark: number[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DFD6', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dShort = (iso: string, en: boolean, year = false) => {
  const q = /^(\d{4})-Q([1-4])$/.exec(iso);                     // quarterly series: "2026-Q3"
  if (q) return en ? `Q${q[2]} ${q[1]}` : `trim. ${q[2]} de ${q[1]}`;
  const [y, m, d] = iso.split('-').map(Number);
  if (!m) return String(y);                                    // yearly series
  if (!d) return `${(en ? MEN : MES)[m - 1]} ${y}`;            // monthly series: month and year
  const s = en ? `${MEN[m - 1]} ${d}` : `${d} ${MES[m - 1]}`;
  return year ? `${s} ${y}` : s;
};
const MLONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const MLONG_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dLong = (iso: string, en: boolean) => {        // the date as a sentence writes it: "17 de diciembre de 2026", "octubre de 2026"
  const q = /^(\d{4})-Q([1-4])$/.exec(iso);
  if (q) return en ? `Q${q[2]} ${q[1]}` : `${['primer', 'segundo', 'tercer', 'cuarto'][+q[2] - 1]} trimestre de ${q[1]}`;
  const [y, m, d] = iso.split('-').map(Number);
  if (!m) return String(y);
  if (!d) return en ? `${MLONG_EN[m - 1]} ${y}` : `${MLONG[m - 1]} de ${y}`;
  return en ? `${MLONG_EN[m - 1]} ${d}, ${y}` : `${d} de ${MLONG[m - 1]} de ${y}`;
};
/* The sentence a journalist can paste: what, value, date, source. An estimate says so. The "as of" date of the source is dropped,
   since the chosen point may be another day. */
export type CitePeriod = 'week' | 'quarter' | 'rolling';
function datePhrase(iso: string, en: boolean, period?: CitePeriod) {
  const [y, m] = iso.split('-').map(Number);
  if (period === 'week') return en ? `week of ${dLong(iso, en)}` : `semana del ${dLong(iso, en)}`;
  if (period === 'quarter' && /^\d{4}-\d{2}$/.test(iso)) return dLong(`${y}-Q${Math.ceil(m / 3)}`, en);
  if (period === 'rolling' && /^\d{4}-\d{2}$/.test(iso)) {       // INEI's moving quarter: the three months ending in this one
    const m0 = m - 2, y0 = m0 < 1 ? y - 1 : y, a = (m0 + 11) % 12;
    const M = en ? MLONG_EN : MLONG;
    return en ? `${M[a]}${y0 !== y ? ` ${y0}` : ''}-${M[m - 1]} ${y}` : `trimestre ${M[a]}${y0 !== y ? ` de ${y0}` : ''}-${M[m - 1]} de ${y}`;
  }
  return dLong(iso, en);
}
function CiteLine({ what, source, sourceEst, p, est, fmt, en, period }: { what: string; source: string; sourceEst?: string; p: Point; est: boolean; fmt: (v: number) => string; en: boolean; period?: CitePeriod }) {
  const [ok, setOk] = useState(false);
  const src = (est && sourceEst ? sourceEst : source).replace(/,? (al|as of) \d+ de \w+$|,? as of \w+ \d+$/, '').replace(/\. (Cifra oficial|Official figure)$/, '').replace(/\.$/, '');
  const txt = en
    ? `${what}: ${fmt(p.v)} (${datePhrase(p.d, en, period)}${est ? ', Qhawarina estimate, not an official figure' : ''}). Source: ${src} (qhawarina.pe)`
    : `${what}: ${fmt(p.v)} (${datePhrase(p.d, en, period)}${est ? ', estimación de Qhawarina, no es una cifra oficial' : ''}). Fuente: ${src} (qhawarina.pe)`;
  const copy = () => { navigator.clipboard?.writeText(txt).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); }).catch(() => {}); };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[13.5px]" style={{ color: SOFT }}>
      <span className="tabular-nums">{en ? 'Marked:' : 'Dato marcado:'} <span style={{ color: INK, fontWeight: 600 }}>{period === 'quarter' && /^\d{4}-\d{2}$/.test(p.d) ? dShort(`${p.d.slice(0, 4)}-Q${Math.ceil(+p.d.slice(5) / 3)}`, en) : dShort(p.d, en, true)} · {fmt(p.v)}</span></span>
      <button onClick={copy} className="underline underline-offset-4 hover:opacity-80" title={txt} aria-live="polite">
        {ok ? (en ? 'Copied' : 'Frase copiada') : (en ? 'Copy as a sentence' : 'Copiar como frase')}</button>
    </div>
  );
}
// what the sentence names for each front-page story (the chart label is written for the chart, not for a quote)
function storyCite(s: { topic: string; chart: { label: L10n }; source: L10n }, en: boolean): { what: string; source: string; sourceEst?: string; period?: CitePeriod } {
  const t = (x: L10n) => (en ? x.en : x.es), base = t(s.chart.label).split(',')[0];
  switch (s.topic) {
    case 'cpi': return { what: en ? "This month's inflation in Lima, Qhawarina estimate" : 'Inflación del mes en Lima estimada por Qhawarina', source: en ? 'Qhawarina, not an official figure' : 'Qhawarina, no es una cifra oficial' };
    case 'gdp': return { what: en ? 'GDP growth against the same quarter a year earlier' : 'Crecimiento del PBI frente al mismo trimestre del año anterior', source: en ? 'INEI and BCRP' : 'INEI y BCRP', sourceEst: en ? 'Qhawarina, with INEI and BCRP data' : 'Qhawarina, con datos del INEI y el BCRP', period: 'quarter' };
    case 'jobs': return { what: en ? 'Unemployment in Lima' : 'Desempleo en Lima', source: t(s.source), period: 'rolling' };
    case 'dengue': return { what: en ? 'Dengue cases in Peru' : 'Casos de dengue en el Perú', source: t(s.source).split(',')[0], period: 'week' };
    case 'wholesale': return { what: en ? `${base}, wholesale price per kilo in Lima` : `${base}, precio mayorista por kilo en Lima`, source: t(s.source).split(',')[0] };
    default: return { what: base, source: t(s.source) };
  }
}
const FORMAT: Record<string, { dec: number; pre: string; suf: string }> = {
  wholesale: { dec: 2, pre: 'S/ ', suf: '' }, dengue: { dec: 0, pre: '', suf: '' }, sea: { dec: 1, pre: '', suf: ' °C' }, cpi: { dec: 1, pre: '', suf: '%' },
};

/* ── Downloads: the chart as an image and its numbers as a table, for newsrooms ── */
export function saveBlob(blob: Blob, name: string) {
  name = name.replace(/[^\w.-]+/g, '_').slice(0, 90);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function downloadCsv(pts: Point[], id: string, en: boolean) {
  const rows = [en ? 'date,value' : 'fecha,valor', ...pts.map(p => `${p.d},${p.v}`)];
  saveBlob(new Blob(['\ufeff' + rows.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' }), `qhawarina-${id}.csv`);
}

/* Optional caption drawn into the image, so a downloaded chart keeps its title, definition and source. */
export type PngCaption = { title?: string; note?: string };

function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/)) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function downloadPng(svg: SVGSVGElement, id: string, W: number, H: number, caption?: PngCaption) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(W));
  clone.setAttribute('height', String(H));
  clone.style.fontFamily = 'Arial, Helvetica, sans-serif';     // web fonts do not load inside an image
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('width', '100%'); bg.setAttribute('height', '100%'); bg.setAttribute('fill', PAPER);
  clone.insertBefore(bg, clone.firstChild);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
  const img = new Image();
  img.onload = () => {
    const k = 2, c = document.createElement('canvas');            // twice the size, sharp in print and on phones
    const pad = 16, m = document.createElement('canvas').getContext('2d')!;
    m.font = 'bold 17px Arial, Helvetica, sans-serif';
    const tl = caption?.title ? wrap(m, caption.title, W - 2 * pad) : [];
    m.font = '12px Arial, Helvetica, sans-serif';
    const nl = caption?.note ? wrap(m, caption.note, W - 2 * pad) : [];
    const top = tl.length ? pad + tl.length * 22 : 0, bottom = nl.length ? nl.length * 16 + pad : 0;
    c.width = W * k; c.height = (H + top + bottom) * k;
    const g = c.getContext('2d')!;
    g.scale(k, k);
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H + top + bottom);
    g.fillStyle = '#2D3142'; g.textBaseline = 'top';
    g.font = 'bold 17px Arial, Helvetica, sans-serif';
    tl.forEach((l, i) => g.fillText(l, pad, pad + i * 22));
    g.drawImage(img, 0, top, W, H);
    g.fillStyle = '#5F605B'; g.font = '12px Arial, Helvetica, sans-serif';
    nl.forEach((l, i) => g.fillText(l, pad, top + H + 4 + i * 16));
    URL.revokeObjectURL(url);
    c.toBlob(b => b && saveBlob(b, `qhawarina-${id}.png`), 'image/png');
  };
  img.src = url;
}

/* ── A chart that answers the cursor ───────────────────────────────────────── */
export function LiveChart({ points, bars, en, dec = 2, pre = '', suf = '', height = 300, color = TERRA, id, ranges = true, spans, estimateFrom, estimateColor = TERRA, downloads = true, refLine, interval, cite, vLine, marks }:
  { marks?: { d: string; label: string; dx?: number; dy?: number }[]; cite?: { what: string; source: string; sourceEst?: string; period?: CitePeriod }; points: Point[]; bars?: boolean; en: boolean; dec?: number; pre?: string; suf?: string; height?: number; color?: string; id: string; ranges?: boolean; spans?: [number, string][]; estimateFrom?: string; estimateColor?: string; downloads?: boolean; interval?: [number,number]; refLine?: { v: number; label: string; margin?: boolean }; vLine?: { d: string; label: string } }) {
  const [span, setSpan] = useState(spans?.[0]?.[0]===31 ? 31 : 0);                       // 0 = everything
  const [hi, setHi] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const [chartWidth, setChartWidth] = useState(540);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setChartWidth(Math.max(320,Math.round(entry.contentRect.width)));
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [points.length]);
  const pts = span && points.length > span ? points.slice(-span) : points;
  useEffect(() => setHi(null), [id, span]);
  if (pts.length < 2) return null;

  const W = chartWidth, H = height, L = 6, R = bars ? 6 : 84, T = 34, B = 28;   // bar charts carry their axis numbers inside, so the bars reach the column's edge
  const vals = pts.map(p => p.v).concat(refLine ? [refLine.v] : [],interval ?? []);       // a reference line stays inside the frame
  const vmin = Math.min(...vals), vmax = Math.max(...vals);
  const lo = bars || vmin >= 0 && vmin < vmax * 0.5 ? Math.min(0, vmin) : vmin - (vmax - vmin) * 0.12;
  const hiV = vmax > lo ? vmax + (vmax - lo) * 0.08 : lo + 1;            // a flat series still gets a range
  const fromZero = lo === 0;                                              // the shaded area only means something from zero
  const bw = (W - L - R) / pts.length;
  const x = (i: number) => bars ? L + (i + 0.5) * bw : L + (i / (pts.length - 1)) * (W - L - R);   // bars: the centre of each bar
  const y = (v: number) => T + (1 - (v - lo) / (hiV - lo)) * (H - T - B);
  // estimateFrom: the first date that is an estimate. Up to it the line is solid; from it, the same solid line in the estimate colour.
  const cut = estimateFrom ? pts.findIndex(p => p.d >= estimateFrom) : -1;
  const seg = (a: number, b: number) => pts.slice(a, b).map((p, i) => `${i ? 'L' : 'M'}${x(a + i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const path = cut === 0 ? '' : cut > 0 ? seg(0, cut) : seg(0, pts.length);
  const estPath = cut === 0 ? seg(0, pts.length) : cut > 0 ? seg(cut - 1, pts.length) : '';
  const area = `${seg(0, pts.length)} L${x(pts.length - 1).toFixed(1)},${(H - B).toFixed(1)} L${x(0).toFixed(1)},${(H - B).toFixed(1)} Z`;
  const fmt = (v: number) => `${pre}${num(en, v, suf.trim().startsWith('%') ? Math.max(dec, 2) : dec)}${suf}`;   // percentages always with two decimals (Carlos, 2026-12-18)
  // round graduations (2, 4, 6... or 0.25, 0.5...) instead of fractions of the range
  const rawStep = (vmax - lo) / 3 || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= rawStep) ?? rawStep;
  const stepDec = Math.max(0, Math.min(3, -Math.floor(Math.log10(step) + 1e-9) + (Math.round(step / mag * 10) % 10 ? 1 : 0)));
  const grid: number[] = [];
  for (let g = Math.ceil((lo + (vmax - lo) * 0.06) / step) * step; g <= vmax + step * 0.001 && grid.length < 5; g += step) grid.push(Math.abs(g) < step * 1e-6 ? 0 : g);
  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * W;
    const i = bars ? Math.floor((sx - L) / bw) : Math.round(((sx - L) / (W - L - R)) * (pts.length - 1));
    setHi(Math.max(0, Math.min(pts.length - 1, i)));
  };
  const cur = Math.min(hi ?? pts.length - 1,pts.length - 1);
  const tipW = 168, tipX = Math.max(L, Math.min(W - tipW - 2, x(cur) - tipW / 2));
  const options: [number, string][] = spans ?? [[30, en ? '1 month' : '1 mes'], [90, en ? '3 months' : '3 meses'], [0, en ? 'All' : 'Todo']];

  return (
    <div style={{ maxWidth: 1200 }}>
      {ranges && !bars && points.length > 45 && (
        <div className="flex flex-wrap gap-1.5 mb-2" role="group" aria-label={en ? 'Period' : 'Periodo'}>
          {options.map(([n, label]) => (
            <button key={n} aria-pressed={span===n} onClick={() => setSpan(n)} className="text-sm px-3 py-1.5 rounded-full font-semibold transition-colors"
              style={{ background: span === n ? INK : 'transparent', color: span === n ? 'white' : SOFT, border: `1px solid ${span === n ? INK : RULE}` }}>{label}</button>
          ))}
        </div>
      )}
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full font-sans h-auto touch-pan-y select-none" style={{ cursor: 'crosshair' }}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => { if (!cite) setHi(null); }} role="img" tabIndex={0}
        onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setHi(h => Math.max(0, Math.min(pts.length - 1, (h ?? pts.length - 1) + (e.key === 'ArrowLeft' ? -1 : 1)))); } }} onBlur={() => { if (!cite) setHi(null); }}
        aria-label={en ? `Chart. Latest value ${fmt(pts[pts.length - 1].v)}` : `Gráfico. Último valor ${fmt(pts[pts.length - 1].v)}`}>
        {grid.map((g, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity="0.09" />
            {/* axis figures share the right margin with the latest value: the one that would touch it is left out */}
            {bars ? <text x={L + 2} y={y(g) - 5} fontSize="13" fill={SOFT} stroke={PAPER} strokeWidth="3" paintOrder="stroke">{num(en, g, Math.min(dec, stepDec))}</text>
            : Math.abs(y(g) - y(pts[pts.length - 1].v)) > 15 && !(refLine?.margin && Math.abs(y(g) - y(refLine.v)) < 15) && <text x={W - R + 10} y={y(g) + 4} fontSize="13" fill={SOFT}>{num(en, g, Math.min(dec, stepDec))}</text>}
          </g>
        ))}
        {vLine && (() => {             // a thin vertical mark on a date (the line itself stays continuous)
          const k = pts.findIndex(p => p.d >= vLine.d);
          if (k <= 0) return null;
          const xv = x(k), right = xv > (W - R) * 0.6;
          return <g>
            <line x1={xv} x2={xv} y1={T - 6} y2={H - B} stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
            <text x={right ? xv - 6 : xv + 6} y={T - 10} fontSize="12.5" fill={SOFT} textAnchor={right ? 'end' : 'start'} stroke={PAPER} strokeWidth="3" paintOrder="stroke">{vLine.label}</text>
          </g>;
        })()}
        {refLine && <g>
          <line x1={L} x2={W - R} y1={y(refLine.v)} y2={y(refLine.v)} stroke={INK} strokeOpacity="0.55" strokeDasharray="5 5" />
          {!refLine.margin ? <text x={L + 4} y={y(refLine.v) - 6} fontSize="13" fill={SOFT} stroke={PAPER} strokeWidth="3" paintOrder="stroke">{refLine.label}</text>
            : Math.abs(y(refLine.v) - y(pts[pts.length - 1].v)) > 15 && <text x={W - R + 10} y={y(refLine.v) + 4} fontSize="13" fill={SOFT}>{refLine.label}</text>}
        </g>}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeOpacity="0.45" />
        {hi === null && <text x={L} y={16} fontSize="13" fontWeight="700" fill={TERRA} opacity="0.8" style={{ letterSpacing: '0.02em' }}>qhawarina.pe</text>}
        {bars
          ? pts.map((p, i) => <rect key={i} x={L + i * bw} y={y(p.v)} width={Math.max(bw - 1, 1)} height={Math.max(H - B - y(p.v), 0)} fill={cut >= 0 && i >= cut ? estimateColor : color} opacity={hi === null || hi === i ? 0.9 : 0.4} />)
          : <>
              {fromZero && <motion.path key={`a${id}${span}`} d={area} fill={color} initial={{ opacity: 0 }} animate={{ opacity: 0.1 }} transition={{ duration: 0.9, delay: 0.3 }} />}
              <motion.path key={`l${id}${span}`} d={path} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
              {estPath && <path d={estPath} fill="none" stroke={estimateColor} strokeWidth="3" strokeLinejoin="round" />}
            </>}
        {marks?.map(m => {             // days worth a name: a dot on the line, and the name where there is room for it
          const k = pts.findIndex(p => p.d === m.d);
          if (k < 0) return null;
          return <g key={m.d}>
            <circle cx={x(k)} cy={y(pts[k].v)} r="4" fill={color} stroke={PAPER} strokeWidth="1.5" />
            {W >= 860 && hi === null && <text x={x(k) + (m.dx ?? 0)} y={y(pts[k].v) - 12 + (m.dy ?? 0)} fontSize="13" fill={INK} textAnchor="middle" stroke={PAPER} strokeWidth="4" paintOrder="stroke">{m.label}</text>}
          </g>;
        })}
        {hi !== null && <line x1={x(cur)} x2={x(cur)} y1={T - 4} y2={H - B} stroke={INK} strokeOpacity="0.35" strokeDasharray="3 3" />}
        {interval && <g transform={'translate('+x(pts.length-1)+' 0)'} stroke={estimateColor} strokeWidth="2">
          <line y1={y(interval[0])} y2={y(interval[1])}/>
          {interval.map((v,i)=><line key={i} x1="-8" x2="8" y1={y(v)} y2={y(v)}/>)}
        </g>}
        {!bars && <circle cx={x(cur)} cy={y(pts[cur].v)} r="5.5" fill={cut >= 0 && cur >= cut ? estimateColor : color} stroke={PAPER} strokeWidth="2.5" />}
        {hi !== null ? (
          <g>
            <rect x={tipX} y={2} width={tipW} height={26} rx={13} fill={INK} />
            <text x={tipX + tipW / 2} y={20} fontSize="13.5" fill="white" textAnchor="middle" fontWeight="600">{dShort(pts[cur].d, en, true)} · {fmt(pts[cur].v)}</text>
          </g>
        ) : bars ? null      /* a bar chart writes no number until a bar is touched: a value floating on the last bar collides with the axis */
          : <text x={x(cur) + 10} y={y(pts[cur].v) + 5} fontSize="14.5" fontWeight="700" fill={INK}>{fmt(pts[cur].v)}</text>}
        {[0, Math.floor(pts.length / 2), pts.length - 1].map(i => (
          <text key={i} x={x(i)} y={H - 8} fontSize="13" fill={SOFT} textAnchor={i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}>{dShort(pts[i].d, en, pts.length > 200)}</text>
        ))}
      </svg>
      {cite && <CiteLine what={cite.what} source={cite.source} sourceEst={cite.sourceEst} period={cite.period} p={pts[cur]} est={cut >= 0 && cur >= cut} fmt={fmt} en={en} />}
      {downloads && <SeriesTable key={id+'-'+span} pts={pts} fmt={fmt} en={en} cut={cut} />}
      {downloads && (
        <p className="text-sm mt-2 flex flex-wrap gap-x-3 justify-end" style={{ color: SOFT }}>
          <span>{en ? 'Download:' : 'Descargar:'}</span>
          <button className="underline underline-offset-4 hover:opacity-80" onClick={() => { setHi(null); requestAnimationFrame(() => ref.current && downloadPng(ref.current, id, W, H)); }}>
            {en ? 'image (PNG)' : 'imagen (PNG)'}
          </button>
          <button className="underline underline-offset-4 hover:opacity-80" onClick={() => downloadCsv(pts, id, en)}>
            {en ? 'data (CSV)' : 'datos (CSV)'}
          </button>
        </p>
      )}
    </div>
  );
}

function SeriesTable({pts,fmt,en,cut}:{pts:Point[];fmt:(v:number)=>string;en:boolean;cut:number}) {
  const [open,setOpen]=useState(false);
  const [page,setPage]=useState(0);
  const size=12;
  const pages=Math.ceil(pts.length/size);
  const current=Math.min(page,pages-1);
  const end=pts.length-current*size;
  const start=Math.max(0,end-size);
  return <details className="border-y border-stone-300 mt-3 text-sm tabular-nums" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer py-2.5 font-semibold">{en?'View data table':'Ver datos en tabla'} · {num(en,pts.length,0)} {en?'observations':'observaciones'}</summary>
    {open && <>
      <table className="w-full text-left">
        <thead><tr className="border-b border-stone-300"><th className="py-2">{en?'Period':'Periodo'}</th><th className="text-right">{en?'Value':'Valor'}</th></tr></thead>
        <tbody>{pts.slice(start,end).reverse().map((p,i)=>
          <tr key={end-i} className="border-b border-stone-200">
            <td className="py-2">{p.d}{cut>=0 && end-1-i>=cut && <span className="ml-2 font-semibold text-[#9A4229]">{en?'Estimate':'Estimación'}</span>}</td>
            <td className="text-right">{fmt(p.v)}</td>
          </tr>)}</tbody>
      </table>
      {pages>1 && <div className="flex items-center justify-between gap-1">
        <button type="button" className="py-3 underline disabled:opacity-40" disabled={current===0} onClick={()=>setPage(current-1)}>{en?'Newer':'Más recientes'}</button>
        <span aria-live="polite">{current+1} / {pages}</span>
        <button type="button" className="py-3 underline disabled:opacity-40" disabled={current===pages-1} onClick={()=>setPage(current+1)}>{en?'Older':'Anteriores'}</button>
      </div>}
    </>}
  </details>;
}

/* ── The stories of the day: the first one is today's lead, the reader can turn the page ── */
export function StoryDeck({ stories, en }: { stories: Story[]; en: boolean }) {
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  const TURN = 10000;
  const t = (s: L10n) => (en ? s.en : s.es);
  useEffect(() => { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setStill(true); }, []);
  useEffect(() => {
    if (held || still || stories.length < 2) return;
    const id = setTimeout(() => setI(v => (v + 1) % stories.length), TURN);
    return () => clearTimeout(id);
  }, [i, held, still, stories.length]);
  const s = stories[i], base = FORMAT[s.topic] ?? { dec: 2, pre: '', suf: '' };
  const f = { dec: s.chart.dec ?? base.dec, pre: s.chart.pre ?? (s.chart.dec != null ? '' : base.pre), suf: s.chart.suf ?? (s.chart.dec != null ? '' : base.suf) };
  const running = !held && !still;

  return (
    <div onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {stories.length > 1 && <><label className="sm:hidden block text-sm font-semibold mb-5">
        {en?'Explore today’s stories':'Explora las noticias del día'}
        <select className="block w-full bg-transparent border border-stone-400 rounded-lg text-base px-3 py-2 mt-1" value={i} onChange={e=>{setI(+e.target.value);setStill(true)}}>
          {stories.map((st,k)=><option key={st.key} value={k}>{t(st.kicker)}</option>)}
        </select>
      </label>
      <div className="font-sans hidden sm:flex overflow-x-auto sm:flex-wrap items-center gap-2 pb-3 mb-4 whitespace-nowrap [&>button]:shrink-0" role="tablist" aria-label={en ? 'Stories of the day' : 'Historias del día'}>
        {stories.map((st, k) => (
          <button key={st.key} role="tab" aria-selected={k === i} onClick={() => {setI(k);setStill(true)}}
            className="relative text-[14px] font-semibold px-4 py-2 rounded-full transition-colors overflow-hidden"
            style={{ background: k === i ? INK : 'transparent', color: k === i ? 'white' : SOFT, border: `1px solid ${k === i ? INK : RULE}` }}>
            {k === 0 && <span className="mr-1.5" style={{ color: k === i ? '#F2B8A4' : TERRA }}>●</span>}{t(st.kicker)}
            {k === i && running && <motion.span key={`bar${i}`} className="absolute left-0 bottom-0 h-[3px]" style={{ background: TERRA }} initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: TURN / 1000, ease: 'linear' }} />}
          </button>
        ))}
        <button onClick={() => setStill(v => !v)} className="text-[13px] font-semibold px-3 py-2 underline underline-offset-4" style={{ color: SOFT }}>
          {still ? (en ? 'Cycle the stories' : 'Pasar las historias') : (en ? 'Stop the stories' : 'Detener las historias')}
        </button>
      </div></>}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={s.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr),minmax(0,1fr)] gap-10 items-center lg:min-h-[410px]">
          <div>
            <h1 className="text-balance mb-5" style={{ fontFamily: SERIF, fontSize: 'clamp(2.2rem, 4.6vw, 3.25rem)', lineHeight: 1.08 }}>{t(s.headline)}</h1>
            <p className="max-w-xl mb-6" style={{ fontSize: '1.125rem', lineHeight: 1.6, color: '#3A3D4A' }}>{t(s.summary)}</p>
            <Link href={s.href} className="inline-block text-[15px] px-5 py-2.5 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
              {t(s.link)} →
            </Link>
          </div>
          <div className="min-w-0 font-sans tabular-nums">
            {s.box ? <DengueSummary box={s.box} en={en} /> :
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
              <span style={{ fontWeight: 650, whiteSpace:'nowrap', letterSpacing:'-0.035em', fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', lineHeight: 1, color: TERRA }}>{s.topic==='wholesale' && s.chart.points.length ? 'S/ '+num(en,s.chart.points[s.chart.points.length-1].v,2) : loc(en, s.big.replace(/^[−-](?=0(?:\.0+)?%$)/,''))}</span>
              <span className="text-[15px]" style={{ color: SOFT }}>{s.topic==='wholesale' ? (en?'per kg':'por kilo') : t(s.big_label)}</span>
            </div>}
            {s.topic === 'sea'
              ? <div className="max-w-[440px]"><SeaLoop en={en} /></div>
              : <><p className="text-[14px] font-semibold mb-2">{t(s.chart.label)}</p>
                  <LiveChart id={s.key} ranges={(s.chart.points[0]?.d.length ?? 0) === 10} spans={s.topic==='wholesale' && s.big_label.es==='en 30 días' && s.chart.points.length>=31 ? [[31,en?'30 days':'30 días'],[91,en?'90 days':'90 días'],[0,en?'All':'Todo']] : undefined} points={s.chart.points} bars={s.chart.bars} en={en} dec={f.dec} pre={f.pre} suf={f.suf} downloads={false}
                    estimateFrom={s.chart.estimate_from} estimateColor="#9AA0AE" cite={storyCite(s, en)} />
                  {s.chart.estimate_from && <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Grey: Qhawarina estimate.' : 'En gris: estimación de Qhawarina.'}</p>}</>}
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>
              {en ? 'Source' : 'Fuente'}: {t(s.source)}. {s.topic === 'sea' ? (en ? 'The film shows the last twelve months.' : 'La película muestra los últimos doce meses.') : (en ? 'Move over the chart to read each value.' : 'Toca el gráfico o usa las flechas para explorar.')}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ── Pick a product, see its price ─────────────────────────────────────────── */
// round axis marks (1, 2, 2,5, 5 times a power of ten) inside [lo, hi]
function niceTicks(lo: number, hi: number): number[] {
  const raw = (hi - lo) / 3 || 1, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(v => v >= raw) ?? raw;
  const out: number[] = [];
  for (let g = Math.ceil(lo / step) * step; g <= hi + 1e-9 && out.length < 6; g += step) out.push(Math.round(g * 1000) / 1000);
  return out;
}

export function PricePicker({ basket, en }: { basket: BasketItem[]; en: boolean }) {
  const [first, pick] = useState(basket[0]?.id);
  const [second, compare] = useState(basket[0]?.subs?.[0] ?? '');     // a food is compared with what can take its place
  const [days, period] = useState(30);
  const [cursor, inspect] = useState<number | null>(null);
  const items = basket.filter(b => b.points.length);
  if (!items.length) return null;
  const a = items.find(b => b.id === first) ?? items[0];
  const b = items.find(b => b.id === second && second !== a.id);
  const series = b ? [a,b] : [a];
  const other = new Map(b?.points.map(p => [p.d,p.v]));
  const rows = a.points.filter(p => !b || other.has(p.d)).map(p => ({
    d:p.d, values:b ? [p.v,other.get(p.d)!] : [p.v]
  }));
  const end = rows[rows.length-1]?.d;
  const shown = rows.filter(r => !days || Date.parse(end)-Date.parse(r.d) <= days*86400000);
  const name = (item: BasketItem) => en ? item.name.en : item.name.es;
  const date = (d:string) => new Date(d+'T12:00:00Z').toLocaleDateString(en?'en-US':'es-PE',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const colors = ['#006963','#AF4224'];
  const values = shown.flatMap(r => r.values);
  const min = Math.min(...values), max = Math.max(...values);
  const pad = Math.max(.03,(max-min)*.1);
  const low = Math.max(0,min-pad), high = max+pad;
  const last = shown.length-1, at = Math.min(cursor ?? last,last);
  const x = (i:number) => 8+407*i/Math.max(1,last);
  const y = (v:number) => 184-163*(v-low)/(high-low);
  return <div className="font-sans min-w-0">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {[a,b].map((item,k) => <label key={k} className="min-w-0 text-sm font-semibold" style={{color:colors[k]}}>
        {k ? (en?'Compare with':'Comparar con') : (en?'Food':'Alimento')}
        <select className="block w-full rounded-lg border border-stone-300 text-base py-2 px-1 my-2 bg-transparent text-slate-900" value={item?.id ?? ''}
          onChange={e => {inspect(null); if(k) compare(e.target.value); else {const nx=items.find(v=>v.id===e.target.value); compare(nx?.subs?.[0] ?? (e.target.value===second ? a.id : second)); pick(e.target.value)}}}>
          {k===1 && <option value="">{en?'None':'Sin comparar'}</option>}
          {items.filter(v=>!k || v!==a).map(v=><option key={v.id} value={v.id}>{name(v)}</option>)}
        </select>
        {item && <span className="font-normal">{item.id==='chicken_retail' ? (en?'Retail':'Minorista') : (en?'Wholesale':'Mayorista')} · S/kg</span>}
      </label>)}
    </div>
    <div className="flex gap-1 my-4 rounded-xl p-1 bg-stone-900/5">
      {[7,30,90,0].map(n=><button key={n} aria-pressed={n===days} onClick={()=>{period(n);inspect(null)}} className="flex-1 rounded-lg text-sm py-2 font-semibold transition-colors" style={{background:n===days?INK:undefined,color:n===days?'white':INK}}>{n?n+(en?' days':' días'):(en?'All':'Todo')}</button>)}
    </div>
    {last<1 ? <p>{en?'Too few shared dates':'Faltan fechas en común'}</p> : <>
      <div aria-live="polite">
        <p className="text-sm mb-2">{date(shown[at].d)} · {en?'Change since':'Cambio desde el'} {date(shown[0].d)}</p>
        <div className="grid grid-cols-2 gap-3 tabular-nums">
          {series.map((v,k)=>{
            const price=shown[at].values[k], base=shown[0].values[k];
            const pct=base>0?Math.round((price/base-1)*1000)/10:null;
            return <div key={v.id} style={{color:colors[k],borderTop:'3px solid'}} className="pt-2">
              <span className="block text-sm font-semibold">{name(v)}</span>
              <strong className="text-xl sm:text-2xl">S/ {num(en,price,2)}</strong>{' '}
              <span className="inline-block text-sm font-semibold">{pct==null?'—':(pct>0?'+':'')+num(en,pct,1)+'%'}</span>
            </div>
          })}
        </div>
      </div>
      <svg viewBox="0 0 480 202" className="w-full touch-pan-y cursor-crosshair" aria-hidden="true"
        onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();inspect(Math.max(0,Math.min(last,Math.round(((e.clientX-r.left)*480/r.width-8)*last/407))))}}
        onPointerLeave={()=>inspect(null)}>
        {niceTicks(low,high).map(g=><g key={g} transform={'translate(0 '+y(g)+')'}>
          <path d="M8 0H415" stroke="#e7e5e4"/><text x="475" y="5" textAnchor="end" fill={SOFT} fontSize="18">{num(en,g,g%1?1:0)}</text>
        </g>)}
        <line x1={x(at)} x2={x(at)} y1="10" y2="188" stroke={SOFT} strokeDasharray="3 4"/>
        {series.map((v,k)=><g key={v.id+days} stroke={colors[k]}>
          <polyline points={shown.map((r,i)=>x(i)+','+y(r.values[k])).join(' ')} fill="none" strokeWidth="3" strokeLinejoin="round"/>
          <circle cx={x(at)} cy={y(shown[at].values[k])} r="5" fill="white" strokeWidth="3"/>
        </g>)}
      </svg>
      <input type="range" className="w-full accent-teal-800 h-7" min={0} max={last} value={at} aria-label={en?'Explore dates':'Explorar fechas'} aria-valuetext={date(shown[at].d)} onChange={e=>inspect(+e.target.value)}/>
      <div className="flex justify-between text-sm"><span>{date(shown[0].d)}</span><span>{date(end)}</span></div>
      <div className="flex flex-wrap justify-between mt-4 text-sm gap-2" style={{color:SOFT}}>
        <span>MIDAGRI · Lima · {shown.length} {en?'dates':'fechas'}</span>
        <button className="underline underline-offset-4" onClick={()=>saveBlob(new Blob([[['Fecha',...series.map(v=>name(v)+' (MIDAGRI Lima S/kg '+(v.id==='chicken_retail'?'minorista':'mayorista')+')')].join(','),...shown.map(r=>[r.d,...r.values].join(','))].join('\n')],{type:'text/csv;charset=utf-8'}),'qhawarina-lima.csv')}>{en?'Download CSV':'Descargar CSV'}</button>
      </div>
    </>}
  </div>;
}

/* ── Peru, department by department ────────────────────────────────────────── */
const RAMP = ['#F4ECE1', '#F0D2BC', '#E6AC8A', '#D5805B', '#B9553A', '#8E2F1B'];
const BREAKS = [20, 100, 250, 500];
const classOf = (v: number) => { if (v <= 0) return 0; const i = BREAKS.findIndex(b => v <= b); return i === -1 ? RAMP.length - 1 : i + 1; };
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W;
const py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const NICE: Record<string, string> = {
  ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios',
};
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();

export function DengueMap({ departments, weekFrom, weekTo, en }: { departments: DengueDept[]; weekFrom: number; weekTo: number; en: boolean }) {
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => {
      setShapes(fc.features.map((ft: any) => {
        const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
        return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, i) => `${i ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
      }));
    }).catch(() => setShapes([]));
  }, []);
  const by = useMemo(() => Object.fromEntries(departments.map(d => [d.name, d])), [departments]);
  const rank = useMemo(() => [...departments].sort((a, b) => b.incidence_recent - a.incidence_recent), [departments]);
  const region = useRegion();
  if (!rank.length) return null;
  const mineName = region ? departments.find(d => depKey(d.name) === region)?.name : undefined;
  const cur = by[sel ?? mineName ?? rank[0].name] ?? rank[0];
  const top = rank.slice(0, 7), max = top[0].incidence_recent || 1;
  const sMax = Math.max(...cur.spark, 1);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,300px),minmax(0,1fr)] gap-8 items-start">
      <div>
        <label className="block font-semibold text-sm mb-3">
          {en?'Department':'Departamento'}
          <select value={cur.name} onChange={e=>setSel(e.target.value)} className="block w-full mt-1 bg-transparent border border-stone-400 rounded-lg px-3 py-2 text-base">
            {Object.keys(by).sort((a,b)=>a.localeCompare(b,'es')).map(n=><option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? 'Map of dengue by department' : 'Mapa del dengue por departamento'}>
          {shapes.map((s, k) => {
            const a = by[s.name], on = cur.name === s.name;
            return <motion.path key={s.name} d={s.d} fill={a ? RAMP[classOf(a.incidence_recent)] : '#D9D5CE'} stroke={on ? INK : PAPER} strokeWidth={on ? 2.4 : 1}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: k * 0.025, duration: 0.4 }}
              onPointerEnter={() => setSel(s.name)} onPointerDown={() => setSel(s.name)} style={{ cursor: 'pointer' }} />;
          })}
          <text x={MAP_W - 6} y={MAP_H - 10} fontSize="13" fontWeight="700" fill={TERRA} opacity="0.75" textAnchor="end" style={{ letterSpacing: '0.02em' }}>qhawarina.pe</text>
        </svg>
        <div className="flex items-center gap-1 mt-2 text-[12px]" style={{ color: SOFT }}>
          <span>0</span>
          {RAMP.map((c, k) => <span key={c} className="h-2.5 flex-1 rounded-sm" style={{ background: c }} title={k ? `> ${[0, ...BREAKS][k - 1]}` : '0'} />)}
          <span>500+</span>
        </div>
        <p className="text-[12px] mt-1" style={{ color: SOFT }}>{en ? `Cases per 100 thousand people, weeks ${weekFrom} to ${weekTo}` : `Casos por 100 mil habitantes, semanas ${weekFrom} a ${weekTo}`}</p>
      </div>
      <div>
        <div className="pb-4 mb-4" style={{ borderBottom: `1px solid ${RULE}` }}>
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold" style={{ color: SOFT }}>{nice(cur.name)}</p>
          <p style={{ fontFamily: SERIF, fontSize: '2.5rem', lineHeight: 1.1 }}>{num(en, cur.cases_recent, 0)} <span className="text-[15px]" style={{ fontFamily: 'inherit', color: SOFT }}>{en ? 'cases in four weeks' : 'casos en cuatro semanas'}</span></p>
          <p className="text-[15px] mb-2" style={{ color: '#3A3D4A' }}>{num(en, cur.cases_year, 0)} {en ? 'so far this year' : 'en lo que va del año'} · {num(en, cur.incidence_recent, 0)} {en ? 'per 100 thousand' : 'por 100 mil'}</p>
          <svg viewBox="0 0 260 44" className="w-full max-w-[320px] h-11" aria-hidden="true">
            {cur.spark.map((v, k) => <rect key={k} x={k * 10} y={44 - (v / sMax) * 42} width={8.5} height={(v / sMax) * 42} fill={TERRA} opacity="0.85" />)}
          </svg>
          <p className="text-[12px]" style={{ color: SOFT }}>{en ? 'Cases per week, last 26 weeks' : 'Casos por semana, últimas 26 semanas'}</p>
        </div>
        <p className="text-[14px] font-semibold mb-2">{en ? 'Where dengue is most intense now, cases per 100 thousand in four weeks' : 'Dónde el dengue es más intenso ahora, casos por 100 mil en cuatro semanas'}</p>
        {top.map(d => (
          <button key={d.name} onPointerEnter={() => setSel(d.name)} onFocus={() => setSel(d.name)} onClick={() => setSel(d.name)}
            className="w-full grid grid-cols-[110px,1fr,48px] items-center gap-2 py-1 text-left text-[15px]" style={{ fontWeight: cur.name === d.name ? 700 : 400 }}>
            <span className="truncate">{nice(d.name)}</span>
            <span className="h-3 rounded-r" style={{ width: `${Math.max((d.incidence_recent / max) * 100, 2)}%`, background: RAMP[classOf(d.incidence_recent)], outline: cur.name === d.name ? `1.5px solid ${INK}` : 'none' }} />
            <span className="tabular-nums text-right">{num(en, d.incidence_recent, 0)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* Figures are written at once. (They used to count up from zero, which showed wrong values on the way.) */
export function CountUp({ text }: { text: string }) {
  return <span className="tabular-nums">{text}</span>;
}

/* ── A band of the figures that change every day, moving across the top of the page ── */
export interface Tick { label: L10n; value: string; change: number | null; pct: boolean; href: string; when?: L10n }   // when: the figure is older than the edition's close
export function Ticker({ items, en }: { items: Tick[]; en: boolean }) {
  const [still, setStill] = useState(false);
  useEffect(() => { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setStill(true); }, []);
  if (!items.length) return null;
  const one = (k: string) => items.map((t, i) => {
    const c = t.change, flat = c == null || Math.abs(c) < 0.005;
    return (
      <Link key={k + i} href={t.href} className="inline-flex items-baseline gap-2 px-5 whitespace-nowrap hover:underline underline-offset-4" style={{ borderRight: `1px solid ${RULE}` }}>
        <span className="text-[13px]" style={{ color: SOFT }}>{en ? t.label.en : t.label.es}</span>
        <b className="text-[15px] tabular-nums" style={{ color: INK }}>{loc(en, t.value)}</b>
        {t.when && <span className="text-[12px]" style={{ color: SOFT }}>{en ? t.when.en : t.when.es}</span>}
        {c != null && <span className="text-[13px] font-semibold tabular-nums" style={{ color: flat ? SOFT : INK }}>
          {flat ? '=' : `${c > 0 ? '▲' : '▼'} ${num(en, Math.abs(c), 2)}${t.pct ? '%' : (en ? ' pts' : ' pts')}`}</span>}
      </Link>
    );
  });
  return (
    <div className="font-sans relative overflow-hidden" style={{ background: '#FFFCF7', borderBottom: `1px solid ${RULE}` }}
      onPointerEnter={() => setStill(true)} onPointerLeave={() => setStill(false)} aria-label={en ? 'Today’s figures' : 'Las cifras de hoy'}>
      <style>{`@keyframes qh-band{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
      <div className={still ? 'overflow-x-auto' : ''}>
        <div className="inline-flex py-2.5" style={{ animation: `qh-band ${items.length * 5}s linear infinite`, animationPlayState: still ? 'paused' : 'running' }}>
          {one('a')}<span aria-hidden="true" className="inline-flex">{one('b')}</span>
        </div>
      </div>
    </div>
  );
}

/* ── What a Lima household's monthly basket of fresh food costs, day by day ── */
export interface TypicalItem { id: string; name: L10n; kg: number; price: number; subs: string[] }
export interface Typical { date: string; cost: number; change_30d: number | null; items: TypicalItem[]; points: Point[]; persons?: number }
export function TypicalBasket({ data, basket, en }: { data: Typical; basket: BasketItem[]; en: boolean }) {
  const t = (s: L10n) => (en ? s.en : s.es);
  const label = new Map(basket.map(b => [b.id, t(b.name)]));
  const c = data.change_30d, up = (c ?? 0) > 0;
  // quantities are those of the average Lima household; a household of n people is scaled in proportion
  const avg = data.persons ?? 3.4;
  const [n, setN] = useState<number | null>(null);
  const k = n == null ? 1 : n / avg;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr),minmax(0,1fr)] gap-12 items-start">
      <div className="min-w-0 lg:sticky lg:top-36">
        <p className="text-[13px] tracking-[0.12em] uppercase font-bold mb-1" style={{ color: SOFT }}>{en ? 'A month of fresh food for a Lima household, at wholesale prices' : 'Un mes de alimentos frescos de un hogar limeño, a precios mayoristas'}</p>
        <p className="mb-1"><span style={{ fontFamily: SERIF, fontSize: 'clamp(2.6rem, 6vw, 3.6rem)', lineHeight: 1, color: TERRA }}>S/ {num(en, data.cost * k, 2)}</span></p>
        <div className="flex flex-wrap items-center gap-2 mb-3 text-[14px]">
          <span style={{ color: SOFT }}>{en ? 'People at home:' : 'Personas en el hogar:'}</span>
          {[null, 1, 2, 3, 4, 5, 6].map(v => <button key={String(v)} onClick={() => setN(v)} aria-pressed={n === v} className="px-3 py-1 rounded-full font-semibold"
            style={{ background: n === v ? INK : 'white', color: n === v ? 'white' : INK, border: `1px solid ${n === v ? INK : RULE}` }}>{v == null ? (en ? `Average (${num(en, avg, 1)})` : `Promedio (${num(en, avg, 1)})`) : v === 6 ? '6+' : v}</button>)}
        </div>
        {n != null && <p className="text-[13px] -mt-1 mb-3" style={{ color: SOFT }}>{en ? `Approximate: the average Lima household (${num(en, avg, 1)} people) scaled in proportion.` : `Aproximado: el hogar limeño promedio (${num(en, avg, 1)} personas) llevado en proporción.`}</p>}
        {c != null && <p className="mb-5 text-[1.0625rem]">{en ? 'The same basket costs ' : 'La misma canasta cuesta '}<b style={{ color: up ? TERRA : TEAL }}>{num(en, Math.abs(c), 2)}% {up ? (en ? 'more' : 'más') : (en ? 'less' : 'menos')}</b>{en ? ' than a month ago.' : ' que hace un mes.'}</p>}
        <p className="text-[15px] font-semibold mb-1">{en ? 'The cost of the basket, day by day' : 'El costo de la canasta, día a día'}</p>
        <LiveChart id="typical-basket" points={k === 1 ? data.points : data.points.map(p => ({ ...p, v: p.v * k }))} en={en} dec={2} pre="S/ " height={260} downloads={false}
          spans={[[30, en ? '1 month' : '1 mes'], [90, en ? '3 months' : '3 meses'], [0, en ? 'A year' : 'Un año']]} />
        <p className="text-[13px] mt-3" style={{ color: SOFT, lineHeight: 1.5 }}>
          {en ? 'Quantities: what a Lima household buys in a month, INEI household survey (ENAHO 2025). Prices: MIDAGRI Lima wholesale, chicken at retail markets. Quantities stay fixed, so the line shows the change in prices. At the shop the total is higher: the figure shows how much it rises or falls.'
            : 'Cantidades: lo que compra un hogar de Lima en un mes, según la Encuesta Nacional de Hogares del INEI (ENAHO 2025). Precios: mayoristas de Lima del MIDAGRI, el pollo en mercados minoristas. Las cantidades no cambian, así que la línea muestra el cambio de los precios. En la bodega o el mercado el total es más alto: la cifra sirve para ver cuánto sube o baja.'}
        </p>
      </div>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold mb-2">{en ? 'What goes in the basket' : 'Qué lleva la canasta'}</p>
        <div style={{ borderTop: `1px solid ${RULE}` }}>
          {data.items.map(it => (
            <div key={it.id} className="py-2.5" style={{ borderBottom: `1px solid ${RULE}` }}>
              <div className="flex items-baseline justify-between gap-3 text-[16px]">
                <span className="min-w-0 truncate">{t(it.name)} <span className="text-[14px]" style={{ color: SOFT }}>· {num(en, it.kg * k, 1)} kg</span></span>
                <span className="tabular-nums whitespace-nowrap"><b>S/ {num(en, it.kg * k * it.price, 2)}</b> <span className="text-[13px]" style={{ color: SOFT }}>(S/ {num(en, it.price, 2)} {en ? 'a kilo' : 'el kilo'})</span></span>
              </div>
              {it.subs.length > 0 && <p className="text-[13px] mt-0.5" style={{ color: SOFT }}>{en ? 'If it rises, switch to ' : 'Si sube, se puede cambiar por '}{it.subs.map(s => label.get(s)).filter(Boolean).join(', ')}</p>}
            </div>
          ))}
        </div>
        <Link href="/canasta" className="inline-block mt-5 text-[15px] px-5 py-2.5 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
          {en ? 'Build your own basket' : 'Arma tu propia canasta'} →
        </Link>
      </div>
    </div>
  );
}

/* ── Electricity and water bills in Lima, month by month: one chart each ── */
export interface Utility { points: Point[]; source: L10n; kwh?: number; m3?: number }
export function Utilities({ data, en }: { data: { electricity?: Utility; water?: Utility }; en: boolean }) {
  const parts: [Utility | undefined, string, string, string][] = [
    [data.electricity, en ? 'Electricity' : 'Luz', en ? 'Monthly bill for 100 kWh in Lima' : 'Recibo mensual por 100 kWh en Lima', '/estadisticas/electricidad'],
    [data.water, en ? 'Water' : 'Agua', en ? 'Monthly bill for 15 m³ of water and sewerage, Sedapal' : 'Recibo mensual por 15 m³ de agua y alcantarillado, Sedapal', '/estadisticas/agua']];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
      {parts.map(([u, kicker, title, href]) => u && u.points.length > 1 && (
        <div key={kicker} className="min-w-0">
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{kicker}</p>
          <h3 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.2 }}>{title}</h3>
          <p className="mb-3"><span style={{ fontFamily: SERIF, fontSize: '2.75rem', lineHeight: 1, color: TERRA }}>S/ {num(en, u.points[u.points.length - 1].v, 2)}</span>
            <span className="text-[15px] ml-2" style={{ color: SOFT }}>{en ? 'a month, VAT included' : 'al mes, con IGV'}</span></p>
          <LiveChart id={`utility-${kicker}`} points={u.points} en={en} dec={2} pre="S/ " height={240} downloads={false} ranges={false} />
          <p className="text-[13px] mt-2 mb-3" style={{ color: SOFT }}>{en ? 'Source' : 'Fuente'}: {en ? u.source.en : u.source.es}.</p>
          <Link href={href} className="text-[15px] font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'See every city' : 'Ver todas las ciudades'} →</Link>
        </div>
      ))}
    </div>
  );
}

/* ── More figures for a theme: dated lines and rankings, two to a row ── */
export interface Extra { kind: 'line' | 'bars'; title: L10n; text: L10n; points?: Point[]; bars_dep?: never; options?: { label: L10n; points: Point[] }[]; band?: [number, number]; estimate_last?: boolean; bars?: { label: string; v: number; dep?: string }[]; dec: number; pre?: string; suf?: string; signed?: boolean; source: L10n; href: string }
export function ExtraBlocks({ blocks, en }: { blocks: Extra[]; en: boolean }) {
  const t = (s: L10n) => (en ? s.en : s.es);
  if (!blocks.length) return null;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-14">
      {blocks.map((b, k) => (
        <div key={k} className="min-w-0 pt-4" style={{ borderTop: `3px solid ${INK}` }}>
          <h3 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.35rem', lineHeight: 1.2 }}>{t(b.title)}</h3>
          <p className="text-[15px] mb-3" style={{ color: SOFT, lineHeight: 1.5 }}>{t(b.text)}</p>
          {b.kind === 'line' && b.points && b.points.length > 1 && <ExtraLine b={b} k={k} en={en} />}
          {b.kind === 'bars' && b.bars && <Bars rows={b.bars} dec={b.dec} suf={b.suf ?? ''} signed={!!b.signed} en={en} />}
          <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Source' : 'Fuente'}: {t(b.source)}. <Link href={b.href} className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'See more' : 'Ver más'} →</Link></p>
        </div>
      ))}
    </div>
  );
}

function ExtraLine({ b, k, en }: { b: Extra; k: number; en: boolean }) {
  const t = (s: L10n) => (en ? s.en : s.es);
  const [o, setO] = useState(0);
  const pts = b.options?.[o]?.points ?? b.points!;
  return (
    <>
      {b.options && b.options.length > 1 &&
        <div className="flex flex-wrap gap-2 mb-2">
          {b.options.map((op, j) => (
            <button key={j} onClick={() => setO(j)} className="px-3 py-1 rounded-full text-[14px] font-semibold border"
              style={{ background: j === o ? INK : 'transparent', color: j === o ? PAPER : INK, borderColor: j === o ? INK : '#C9C4BB' }}>{t(op.label)}</button>
          ))}
        </div>}
      <LiveChart id={`extra-${k}-${t(b.title)}-${o}`} points={pts} en={en} dec={b.dec} pre={b.pre ?? ''} suf={b.suf ?? ''} height={230} downloads={false} ranges={false}
        refLine={b.band ? { v: b.band[1], label: en ? `Target ceiling, ${b.band[1]}%` : `Techo de la meta, ${b.band[1]}%` } : undefined}
        estimateFrom={b.estimate_last ? pts[pts.length - 1]?.d : undefined} estimateColor="#9AA0AE"
        cite={{ what: t(b.title).split(',')[0].replace(/ (frente a la meta|against the target)$/, '') + (b.options && b.options.length > 1 ? ` (${t(b.options[o].label).toLowerCase()})` : ''),
          source: t(b.source), period: /EPE/.test(b.source.es) ? 'rolling' : undefined }} />
      {b.estimate_last && <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Grey: estimate, not yet official.' : 'En gris: estimación, todavía no oficial.'}</p>}
    </>
  );
}

function Bars({ rows, dec, suf, signed, en }: { rows: { label: string; v: number; dep?: string }[]; dec: number; suf: string; signed: boolean; en: boolean }) {
  const [open, setOpen] = useState(false);
  const region = useRegion();
  const mine = (r: { dep?: string }) => !!region && r.dep === region;
  const top = Math.max(...rows.map(r => Math.abs(r.v)), 1e-9);
  const first = rows.slice(0, 10);
  const shown = open ? rows : first.concat(rows.slice(10).filter(mine));
  return (
    <div className="font-sans">
      {shown.map(r => {
        const w = (Math.abs(r.v) / top) * (signed ? 50 : 100);
        const color = signed ? (r.v >= 0 ? TERRA : '#7D8392') : TERRA;     // direction by side of the axis, no good/bad colour
        const rank = rows.indexOf(r) + 1;
        return (
          <div key={r.label} className="grid grid-cols-[minmax(0,118px),1fr,64px] sm:grid-cols-[minmax(0,200px),1fr,72px] items-center gap-2 py-1 text-[15px] rounded"
            style={mine(r) ? { background: '#F3E3D9', fontWeight: 700, outline: `1.5px solid ${TERRA}` } : undefined}>
            <span className="truncate">{mine(r) ? '● ' : ''}{r.label}{mine(r) && rank > 10 && !open && <span className="font-normal text-[13px]" style={{ color: SOFT }}> {en ? `(#${rank})` : `(${rank}.º)`}</span>}</span>
            <span className="relative h-4">
              {signed && <span className="absolute top-0 bottom-0 w-px" style={{ left: '50%', background: INK, opacity: 0.35 }} />}
              <span className="absolute top-0.5 bottom-0.5 rounded-sm" style={{ background: color, width: `${w}%`, left: signed ? (r.v >= 0 ? '50%' : `${50 - w}%`) : 0 }} />
            </span>
            <span className="tabular-nums text-right font-semibold">{signed && r.v > 0 ? '+' : ''}{num(en, r.v, dec)}{suf}</span>
          </div>
        );
      })}
      {rows.length > 10 && <button onClick={() => setOpen(v => !v)} className="text-[14px] font-semibold underline underline-offset-4 mt-2" style={{ color: TERRA }}>
        {open ? (en ? 'Show fewer' : 'Ver menos') : (en ? `Show all ${rows.length}` : `Ver los ${rows.length}`)}</button>}
    </div>
  );
}

/* ── Dengue week by week: map with play button and a week slider. Fixed colour scale between frames; the last
   weeks are marked because the source is still filling them in. Opens on the latest complete week. ── */
export interface DengueFilm { weeks: string[]; starts: string[]; incomplete: number; departments: { name: string; inc: number[] }[]; national: number[] }
const FRAMP = ['#EFE9E1', '#F6D7BF', '#EFB38C', '#E08A5C', '#C65D3B', '#9A3F24', '#6B2614'];
const FBREAKS = [1, 5, 15, 40, 80, 150];
const fclass = (v: number) => (v <= 0 ? 0 : FBREAKS.findIndex(b => v < b) === -1 ? 6 : FBREAKS.findIndex(b => v < b));
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MONTHS3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function DengueFilmMap({ film, en }: { film: DengueFilm; en: boolean }) {
  const n = film.weeks.length, lastFull = n - 1 - film.incomplete;
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [i, setI] = useState(lastFull);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => {
      setShapes(fc.features.map((ft: any) => {
        const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
        return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
      }));
    }).catch(() => setShapes([]));
  }, []);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setI(v => { if (v >= n - 1) { setPlaying(false); return v; } return v + 1; }), 170);
    return () => clearInterval(t);
  }, [playing, n]);
  const by = useMemo(() => Object.fromEntries(film.departments.map(d => [d.name, d])), [film]);
  const rank = [...film.departments].sort((a, b) => b.inc[i] - a.inc[i]).slice(0, 8);
  const max = Math.max(rank[0]?.inc[i] ?? 1, 1);
  const region = useRegion();
  const mine = region ? film.departments.find(x => depKey(x.name) === region)?.name : undefined;
  const cur = sel ? by[sel] : mine ? by[mine] : null;
  const [y, m, d] = film.starts[i].split('-');
  const label = en ? `Week ${+film.weeks[i].slice(5)} of ${y} · from ${MONTHS3[+m - 1]} ${+d}` : `Semana ${+film.weeks[i].slice(5)} de ${y} · desde el ${+d} ${MESES[+m - 1]}`;
  const late = i > lastFull;
  const natMax = Math.max(...film.national, 1);
  const W = 600, H = 90;
  const linePts = (arr: number[], top: number) => arr.slice(0, i + 1).map((v, k) => `${(k / (n - 1)) * W},${H - (v / top) * (H - 8)}`).join(' ');
  const curMax = cur ? Math.max(...cur.inc, 1) : 1;
  // from the default frame (or the end) playing starts in 2023, from any other week it continues
  const play = () => { if (!playing && i >= lastFull) setI(0); setPlaying(p => !p); };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <button onClick={play} className="px-4 py-2 rounded-full text-white font-semibold text-[15px]" style={{ background: TERRA }} aria-label={playing ? 'Pausa' : 'Reproducir'}>
          {playing ? (en ? '❚❚ Pause' : '❚❚ Pausa') : (en ? '▶ Play since 2023' : '▶ Reproducir desde 2023')}
        </button>
        <p className="font-bold text-[17px]" style={{ color: TERRA }}>{label}</p>
        {late && <p className="text-[13px] italic" style={{ color: SOFT }}>{en ? 'Recent week: the count is still being filled in' : 'Semana reciente: la cifra aún se completa'}</p>}
      </div>
      <input type="range" min={0} max={n - 1} value={i} onChange={e => { setPlaying(false); setI(+e.target.value); }} className="w-full mb-6" style={{ accentColor: TERRA }} aria-label={en ? 'Week' : 'Semana'} />
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,320px),minmax(0,1fr)] gap-8 items-start">
        <div>
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? 'Dengue map by week' : 'Mapa del dengue por semana'}>
            {shapes.map(s => {
              const a = by[s.name], on = sel === s.name;
              return <path key={s.name} d={s.d} fill={a ? FRAMP[fclass(a.inc[i])] : '#D9D5CE'} stroke={on ? INK : PAPER} strokeWidth={on ? 2.4 : 1}
                opacity={late ? 0.75 : 1} style={{ cursor: 'pointer', transition: 'fill 120ms linear' }}
                onPointerEnter={() => setSel(s.name)} onPointerDown={() => setSel(s.name)} />;
            })}
            <text x={MAP_W - 6} y={MAP_H - 10} fontSize="13" fontWeight="700" fill={TERRA} opacity="0.75" textAnchor="end">qhawarina.pe</text>
          </svg>
          <div className="flex items-center gap-1 mt-2 text-[12px]" style={{ color: SOFT }}>
            {FRAMP.map((c, k) => <span key={c} className="flex-1"><span className="block h-2.5 rounded-sm" style={{ background: c }} /><span>{['0', '1', '5', '15', '40', '80', '150+'][k]}</span></span>)}
          </div>
          <p className="text-[12px] mt-1" style={{ color: SOFT }}>{en ? 'Cases per 100 thousand people in the week. Same colour scale every week.' : 'Casos por 100 mil habitantes en la semana. La escala de color es la misma todas las semanas.'}</p>
        </div>
        <div className="min-w-0">
          {cur ? (
            <div className="pb-4 mb-4" style={{ borderBottom: `1px solid ${RULE}` }}>
              <p className="text-[13px] tracking-[0.14em] uppercase font-bold" style={{ color: SOFT }}>{nice(cur.name)}</p>
              <p style={{ fontFamily: SERIF, fontSize: '2.2rem', lineHeight: 1.1 }}>{num(en, cur.inc[i], 1)} <span className="text-[15px]" style={{ color: SOFT }}>{en ? 'cases per 100 thousand this week' : 'casos por 100 mil esa semana'}</span></p>
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20 mt-2" aria-hidden="true">
                <polyline points={cur.inc.map((v, k) => `${(k / (n - 1)) * W},${H - (v / curMax) * (H - 8)}`).join(' ')} fill="none" stroke="#D9D5CE" strokeWidth="2" />
                <polyline points={linePts(cur.inc, curMax)} fill="none" stroke={TERRA} strokeWidth="2.5" />
              </svg>
              <p className="text-[12px]" style={{ color: SOFT }}>{en ? 'Its weekly curve since 2023' : 'Su curva semanal desde 2023'}. <button className="underline" onClick={() => setSel(null)}>{en ? 'Back to the ranking' : 'Volver al ranking'}</button></p>
            </div>
          ) : (
            <>
              <p className="text-[14px] font-semibold mb-2">{en ? 'Most cases per inhabitant that week' : 'Más casos por habitante esa semana'}</p>
              {rank.map(r => (
                <button key={r.name} onClick={() => setSel(r.name)} className="w-full grid grid-cols-[130px,1fr,56px] items-center gap-2 py-1 text-left text-[15px]">
                  <span className="truncate">{nice(r.name)}</span>
                  <span className="h-3 rounded-r" style={{ width: `${Math.max((r.inc[i] / max) * 100, 1)}%`, background: FRAMP[fclass(r.inc[i])], transition: 'width 120ms linear' }} />
                  <span className="tabular-nums text-right">{num(en, r.inc[i], 0)}</span>
                </button>
              ))}
              <p className="text-[12px] mt-1" style={{ color: SOFT }}>{en ? 'Cases per 100 thousand. Touch a department to see its curve.' : 'Casos por 100 mil. Toca un departamento para ver su curva.'}</p>
            </>
          )}
          <p className="text-[14px] font-semibold mt-5 mb-1">{en ? 'Cases in the whole country each week' : 'Casos en todo el país cada semana'}: {num(en, film.national[i], 0)}</p>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20" aria-hidden="true">
            <polyline points={film.national.map((v, k) => `${(k / (n - 1)) * W},${H - (v / natMax) * (H - 8)}`).join(' ')} fill="none" stroke="#D9D5CE" strokeWidth="2" />
            <polyline points={linePts(film.national, natMax)} fill="none" stroke={TERRA} strokeWidth="2.5" />
            <rect x={((lastFull + 1) / (n - 1)) * W} y={0} width={W - ((lastFull + 1) / (n - 1)) * W} height={H} fill={SOFT} opacity="0.12" />
          </svg>
          <div className="relative h-4 text-[12px]" style={{ color: SOFT }}>
            {film.weeks.map((w, k) => w.endsWith('-01') ? <span key={w} className="absolute" style={{ left: `${(k / (n - 1)) * 100}%` }}>{w.slice(0, 4)}</span> : null)}
          </div>
          <p className="text-[12px] mt-1" style={{ color: SOFT }}>{en ? 'Shaded: recent weeks still being filled in. Source: CDC-MINSA.' : 'En gris: semanas recientes que aún se completan. Fuente: CDC-MINSA.'}</p>
        </div>
      </div>
    </div>
  );
}

/* ── Small tools: the reader types or slides, the page answers with a sentence ── */
export interface Tools {
  income?: { year: number; points: [number, number][] };
  power?: { date: string; igv: number; fixed_le140: number; energy_0_30: number; fixed_31_140: number; first30_soles: number; energy_31_140: number; fixed_gt140: number; energy_gt140: number };
  water?: { igv: number; points: [number, number][] };
  cpi?: { index: [string, number][] };
}
const box = { background: 'white', border: `1.5px solid ${INK}`, color: INK, fontSize: '1.125rem' } as const;

// where a monthly income per person falls among Peruvians: linear between the ENAHO percentiles, open at the ends
export function IncomeTool({ data, en }: { data: NonNullable<Tools['income']>; en: boolean }) {
  const [inc, setInc] = useState(3000), [n, setN] = useState(4);
  const pp = inc / Math.max(n, 1), P = data.points;
  let share: number | null = null, txt = '';
  if (pp < P[0][1]) txt = en ? 'less than 10% of Peruvians have less' : 'menos del 10% de los peruanos tiene menos';
  else if (pp > P[P.length - 1][1]) txt = en ? 'more than 90% of Peruvians have less' : 'más del 90% de los peruanos tiene menos';
  else {
    for (let k = 1; k < P.length; k++) if (pp <= P[k][1]) { share = P[k - 1][0] + (P[k][0] - P[k - 1][0]) * (pp - P[k - 1][1]) / (P[k][1] - P[k - 1][1]); break; }
    txt = en ? `about ${Math.round(share!)}% of Peruvians have less` : `alrededor del ${Math.round(share!)}% de los peruanos tiene menos`;
  }
  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
        <label className="font-semibold text-[15px]">{en ? 'Household income a month (S/)' : 'Ingreso del hogar al mes (S/)'}
          <input type="number" min={0} step={100} value={inc} onChange={e => setInc(Math.max(0, +e.target.value))} className="block w-full mt-1 rounded-lg px-3 py-2" style={box} /></label>
        <label className="font-semibold text-[15px]">{en ? 'People in the household' : 'Personas en el hogar'}
          <input type="number" min={1} max={20} value={n} onChange={e => setN(Math.min(20, Math.max(1, +e.target.value)))} className="block w-full mt-1 rounded-lg px-3 py-2" style={box} /></label>
      </div>
      <p style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.25 }}>{en ? 'That is ' : 'Son '}<span style={{ color: TERRA }}>S/ {num(en, pp, 0)}</span>{en ? ' per person a month: ' : ' por persona al mes: '}{txt}.</p>
      <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? `Compared with the income per person of all Peruvians in ${data.year}, ENAHO (INEI). The survey counts every income of the household, not only wages: transfers, what it produces for itself and the rent it would pay if it owns its home. Add them, or your household will look poorer than it is. Nothing you type leaves your browser.` : `Comparado con el ingreso por persona de todos los peruanos en ${data.year}, ENAHO del INEI. La encuesta cuenta todos los ingresos del hogar, no solo los sueldos: transferencias, lo que produce para su propio consumo y el alquiler que pagaría si la vivienda es propia. Súmalos, o tu hogar parecerá más pobre de lo que es. Lo que escribes no sale de tu navegador.`}</p>
    </div>
  );
}

// the Lima power bill for any monthly consumption, tier by tier as the tariff sheet prices it, VAT included
type Levels = { city: string; eps?: string; points: [number, number][] };
const interp = (P: [number, number][], x: number) => {           // straight line between published bill levels; past the last one, the last step's slope
  const k = Math.min(P.length - 1, Math.max(1, P.findIndex(([q]) => q >= x)));
  const [a, b] = [P[k - 1], P[k]];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
};
export function BillTool({ power, water, regions, en }: { power?: Tools['power']; water?: Tools['water']; regions?: Record<string, RegionFacts>; en: boolean }) {
  const [kwh, setKwh] = useState(100), [m3, setM3] = useState(15);
  const region = useRegion();
  const R = region && region !== 'LIMA' && region !== 'CALLAO' ? regions?.[region] : undefined;
  const pl = R?.power_levels, wl = R?.water_levels;
  const p = power;
  const pw = pl ? interp(pl.points, kwh) : p ? (kwh <= 30 ? p.fixed_le140 + p.energy_0_30 * kwh / 100 : kwh <= 140 ? p.fixed_31_140 + p.first30_soles + p.energy_31_140 * (kwh - 30) / 100 : p.fixed_gt140 + p.energy_gt140 * kwh / 100) * p.igv : null;
  const W = wl ? wl.points : (water?.points ?? []).map(([q, v]) => [q, v * water!.igv] as [number, number]);
  const wb = W.length > 1 ? interp(W, m3) : null;
  const pcity = pl ? pl.city : 'Lima', wname = wl ? `${wl.eps?.replace(/ S\.?A\.?$/i, '') ?? ''} (${wl.city})` : 'Sedapal';
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
      {pw != null && <div>
        <p className="font-semibold text-[15px] mb-1">{en ? 'Electricity used in a month' : 'Luz que usas en un mes'}: {kwh} kWh</p>
        <input type="range" min={10} max={300} step={5} value={kwh} onChange={e => setKwh(+e.target.value)} className="w-full" style={{ accentColor: TERRA }} />
        <p style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1.1, color: TERRA }}>S/ {num(en, pw, 2)}</p>
        <p className="text-[14px]" style={{ color: SOFT }}>{pl
          ? (en ? `a month in ${pcity}, VAT included. Residential tariff of the city's power system (Osinergmin).` : `al mes en ${pcity}, con IGV. Tarifa residencial del sistema eléctrico de la ciudad (Osinergmin).`)
          : (en ? 'a month in Lima, VAT included. Above 140 kWh every kWh is charged at the higher rate.' : 'al mes en Lima, con IGV. Por encima de 140 kWh todos los kWh se cobran a la tarifa más alta.')}</p>
      </div>}
      {wb != null && <div>
        <p className="font-semibold text-[15px] mb-1">{en ? 'Water used in a month' : 'Agua que usas en un mes'}: {m3} m³</p>
        <input type="range" min={W[0][0]} max={W[W.length - 1][0]} step={1} value={Math.min(m3, W[W.length - 1][0])} onChange={e => setM3(+e.target.value)} className="w-full" style={{ accentColor: TERRA }} />
        <p style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1.1, color: TERRA }}>S/ {num(en, wb, 2)}</p>
        <p className="text-[14px]" style={{ color: SOFT }}>{en ? `a month with ${wname}, water and sewerage, VAT included.` : `al mes con ${wname}, agua y alcantarillado, con IGV.`}</p>
      </div>}
      {region && !R && region !== 'LIMA' && region !== 'CALLAO' && <p className="text-[13px] md:col-span-2" style={{ color: SOFT }}>{en ? 'No tariff for your region yet: showing Lima.' : 'Aún no hay tarifas para tu región: se muestra Lima.'}</p>}
    </div>
  );
}

// what S/ 100 of a past month is worth today, with the Lima CPI
export function MoneyTool({ data, en }: { data: NonNullable<Tools['cpi']>; en: boolean }) {
  const I = data.index, last = I[I.length - 1];
  const [from, setFrom] = useState(I[Math.max(0, I.length - 13)][0]);
  const [amt, setAmt] = useState(100);
  const base = I.find(([m]) => m === from)?.[1] ?? last[1];
  const today = amt * last[1] / base;
  const years = Array.from(new Set(I.map(([m]) => m.slice(0, 4))));
  const [y, mo] = from.split('-');
  const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const MONTHS_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const lastLabel = en ? `${MONTHS_L[+last[0].slice(5) - 1]} ${last[0].slice(0, 4)}` : `${MESES_L[+last[0].slice(5) - 1]} de ${last[0].slice(0, 4)}`;
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5 text-[15px] font-semibold">
        <label>{en ? 'Amount (S/)' : 'Monto (S/)'}<input type="number" min={1} value={amt} onChange={e => setAmt(Math.max(1, +e.target.value))} className="block w-28 mt-1 rounded-lg px-3 py-2" style={box} /></label>
        <label>{en ? 'Month' : 'Mes'}<select value={+mo} onChange={e => { const m = `${y}-${String(e.target.value).padStart(2, '0')}`; if (I.some(([q]) => q === m)) setFrom(m); }} className="block mt-1 rounded-lg px-3 py-2" style={box}>
          {(en ? MONTHS_L : MESES_L).map((n, k) => <option key={n} value={k + 1}>{n}</option>)}</select></label>
        <label>{en ? 'Year' : 'Año'}<select value={y} onChange={e => { const m = `${e.target.value}-${mo}`; setFrom(I.some(([q]) => q === m) ? m : I.filter(([q]) => q.startsWith(e.target.value))[0][0]); }} className="block mt-1 rounded-lg px-3 py-2" style={box}>
          {years.map(n => <option key={n} value={n}>{n}</option>)}</select></label>
      </div>
      <p style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.25 }}>{en ? `S/ ${num(en, amt, 0)} of ${MONTHS_L[+mo - 1]} ${y} buy what ` : `S/ ${num(en, amt, 0)} de ${MESES_L[+mo - 1]} de ${y} compran lo que hoy cuesta `}<span style={{ color: TERRA }}>S/ {num(en, today, 2)}</span>{en ? ' costs today.' : '.'}</p>
      <p className="text-[14px] mt-1">{en ? `Prices rose ${num(en, 100 * (today / amt - 1), 2)}% since then.` : `Los precios subieron ${num(en, 100 * (today / amt - 1), 2)}% desde entonces.`}</p>
      <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? `Lima consumer price index (INEI), up to ${lastLabel}.` : `Índice de precios al consumidor de Lima (INEI), hasta ${lastLabel}.`}</p>
    </div>
  );
}


/* ── "Mi región": one choice for the whole page. Kept in the browser and in the address (?region=); every ranking and
   map marks that department, and a strip gathers its figures. It highlights, it never replaces the national news. ── */
export const depKey = (s: string) => s.split(' (')[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
export function useRegion(): string | null {
  const [r, setR] = useState<string | null>(null);
  useEffect(() => {
    const url = new URLSearchParams(window.location.search).get('region');
    if (url) localStorage.setItem('qh_region', url);
    const read = () => setR(localStorage.getItem('qh_region'));
    read();
    window.addEventListener('qh-region', read);
    return () => window.removeEventListener('qh-region', read);
  }, []);
  return r;
}
function setRegion(k: string | null) {
  if (k) localStorage.setItem('qh_region', k); else localStorage.removeItem('qh_region');
  const u = new URL(window.location.href);
  if (k) u.searchParams.set('region', k); else u.searchParams.delete('region');
  window.history.replaceState(window.history.state, '', u.toString());
  window.dispatchEvent(new Event('qh-region'));
}
export interface RegionFacts { name: string; poverty?: number; dengue_recent?: number; dengue_year?: number; gdp?: number; cpi_city?: string; cpi?: number; power?: number; water?: number; rain?: number; power_levels?: Levels; water_levels?: Levels }

export function RegionBar({ regions, en }: { regions: Record<string, RegionFacts>; en: boolean }) {
  const r = useRegion();
  const f = r ? regions[r] : null;
  const keys = Object.keys(regions).sort((a, b) => regions[a].name.localeCompare(regions[b].name, 'es'));
  const item = (label: string, value: string | null, note?: string) => value == null ? null : (
    <div className="min-w-0"><p className="text-[12px] uppercase tracking-[0.1em] font-bold" style={{ color: SOFT }}>{label}</p>
      <p className="text-[1.25rem] font-semibold tabular-nums" style={{ color: INK }}>{value}</p>{note && <p className="text-[12px]" style={{ color: SOFT }}>{note}</p>}</div>);
  return (
    <section className="font-sans" style={{ background: '#F3EEE6', borderBottom: `1px solid ${RULE}` }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-[15px] font-semibold" htmlFor="qh-region">{en ? 'My region' : 'Mi región'}</label>
          <select id="qh-region" value={r ?? ''} onChange={e => setRegion(e.target.value || null)} className="rounded-full px-4 py-2 text-[15px] font-semibold" style={{ background: 'white', border: `1.5px solid ${INK}` }}>
            <option value="">{en ? 'Choose a department' : 'Elige un departamento'}</option>
            {keys.map(k => <option key={k} value={k}>{regions[k].name}</option>)}
          </select>
          {!f && <p className="text-[14px]" style={{ color: SOFT }}>{en ? 'Your department is marked in every map and ranking on the page.' : 'Tu departamento se marca en todos los mapas y rankings de la página.'}</p>}
          {f && <button onClick={() => setRegion(null)} className="text-[14px] underline underline-offset-4" style={{ color: SOFT }}>{en ? 'Remove' : 'Quitar'}</button>}
        </div>
        {f && <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-3 mt-4">
          {item(en ? 'Poverty 2026, estimate' : 'Pobreza 2026, estimación', f.poverty != null ? `${num(en, f.poverty, 0)}%` : null)}
          {item(en ? 'Growth, estimate' : 'Crecimiento, estimación', f.gdp != null ? `${f.gdp > 0 ? '+' : ''}${num(en, f.gdp, 2)}%` : null, en ? 'this quarter' : 'este trimestre')}
          {item(en ? 'Inflation, 12 months' : 'Inflación, 12 meses', f.cpi != null ? `${num(en, f.cpi, 2)}%` : null, f.cpi_city)}
          {item(en ? 'Dengue, 4 weeks' : 'Dengue, 4 semanas', f.dengue_recent != null ? num(en, f.dengue_recent, 0) : null, en ? 'cases per 100 thousand' : 'casos por 100 mil')}
          {item(en ? 'Power bill, 100 kWh' : 'Luz, 100 kWh', f.power != null ? `S/ ${num(en, f.power, 2)}` : null, en ? 'VAT included' : 'con IGV')}
          {item(en ? 'Rain against normal' : 'Lluvia frente a lo normal', f.rain != null ? `${f.rain > 0 ? '+' : ''}${num(en, f.rain, 0)} mm` : null, en ? 'last month' : 'último mes')}
        </div>}
      </div>
    </section>
  );
}


/* ── The dengue summary: Peru or one department, the main counts side by side ── */
interface DengueRow { name: string; key: string; year: number; last_week: number | null; recent: number; last_year: number; deaths: number; deaths_inv: number }
export interface DengueBox { week: number; date: string; year: number; recent_weeks: number; national: DengueRow; departments: DengueRow[] }
export function DengueSummary({ box, en }: { box: DengueBox; en: boolean }) {
  const region = useRegion();
  const [sel, setSel] = useState<string | null>(null);
  const key = sel ?? (region && box.departments.some(d => depKey(d.key) === region) ? box.departments.find(d => depKey(d.key) === region)!.key : 'PERU');
  const r = key === 'PERU' ? box.national : box.departments.find(d => d.key === key) ?? box.national;
  const ratio = r.last_year ? r.year / r.last_year : null;
  const cell = (v: string, label: string, strong = false) => (
    <div className="min-w-0"><p style={{ fontSize: strong ? '1.65rem' : '1.3rem', fontWeight: 650, lineHeight: 1.1, color: strong ? TERRA : INK, letterSpacing: '-0.02em' }}>{v}</p>
      <p className="text-[12.5px] leading-tight" style={{ color: SOFT }}>{label}</p></div>);
  const top = box.departments.slice(0, 4);
  return (
    <div className="mb-4 pb-3" style={{ borderBottom: `1px solid ${RULE}` }}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <select value={key} onChange={e => setSel(e.target.value)} className="rounded-full px-3 py-1 text-[14px] font-semibold bg-transparent" style={{ border: `1.5px solid ${INK}` }}>
          <option value="PERU">{en ? 'All of Peru' : 'Todo el Perú'}</option>
          {[...box.departments].sort((a, b) => a.name.localeCompare(b.name, 'es')).map(d => <option key={d.key} value={d.key}>{d.name}</option>)}
        </select>
        {ratio != null && <span className="text-[13px]" style={{ color: SOFT }}>{en ? `${ratio >= 1 ? num(en, ratio, 1) + '×' : num(en, 100 * ratio, 0) + '% of'} same weeks of ${box.year - 1}` : `${ratio >= 1 ? num(en, ratio, 1) + ' veces' : num(en, 100 * ratio, 0) + '% de'} las mismas semanas de ${box.year - 1}`}</span>}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
        {cell(num(en, r.year, 0), en ? `cases in ${box.year}` : `casos en ${box.year}`, true)}
        {cell(num(en, r.deaths, 0), en ? `deaths${r.deaths_inv ? ` (+${r.deaths_inv} under review)` : ''}` : `muertes${r.deaths_inv ? ` (+${r.deaths_inv} en investigación)` : ''}`, true)}
        {cell(r.last_week != null ? num(en, r.last_week, 0) : '–', en ? `cases, week ${box.week}` : `casos, semana ${box.week}`)}
        {cell(num(en, r.recent, 0), en ? `cases, last ${box.recent_weeks} weeks` : `casos, últimas ${box.recent_weeks} semanas`)}
      </div>
      {key === 'PERU' && <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Most cases: ' : 'Más contagiados: '}{top.map((d, k) => <span key={d.key}>{k ? ', ' : ''}<button onClick={() => setSel(d.key)} className="underline underline-offset-2" style={{ color: INK }}>{d.name}</button> {num(en, d.year, 0)}</span>)}</p>}
    </div>
  );
}

/* ── The same product at the wholesale market and on the supermarket shelf: one row per product, a dot for each ── */
export interface Shelf { date: string; rows: { name: L10n; wholesale: number; wholesale_date: string; store: number; low: number; high: number; stores: [string, number][] }[] }
export function ShelfVsWholesale({ data, en }: { data: Shelf; en: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const top = Math.max(...data.rows.map(r => r.high)) * 1.05;
  const pc = (v: number) => `${(100 * v) / top}%`;
  return (
    <div className="font-sans">
      <div className="flex gap-5 text-[13.5px] mb-3" style={{ color: SOFT }}>
        <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: TEAL }} />{en ? 'Wholesale market' : 'Mercado mayorista'}</span>
        <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: TERRA }} />{en ? 'Supermarket (median)' : 'Supermercado (mediana)'}</span>
      </div>
      {data.rows.map((r, k) => (
        <div key={r.name.es} className="py-1.5" style={{ borderBottom: `1px solid ${RULE}` }}>
          <button onClick={() => setOpen(open === k ? null : k)} className="w-full grid grid-cols-[minmax(0,112px),1fr,58px] sm:grid-cols-[minmax(0,170px),1fr,72px] items-center gap-2 text-left text-[15px]">
            <span className="truncate">{en ? r.name.en : r.name.es}</span>
            <span className="relative h-5">
              <span className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded" style={{ left: pc(r.wholesale), width: `calc(${pc(r.store)} - ${pc(r.wholesale)})`, background: '#E7D3C8' }} />
              <span className="absolute top-1/2 w-3 h-3 rounded-full -translate-y-1/2 -translate-x-1/2" style={{ left: pc(r.wholesale), background: TEAL }} />
              <span className="absolute top-1/2 w-3 h-3 rounded-full -translate-y-1/2 -translate-x-1/2" style={{ left: pc(r.store), background: TERRA }} />
            </span>
            <span className="text-right font-semibold tabular-nums">{num(en, r.store / r.wholesale, 1)}×</span>
          </button>
          {open === k && <p className="text-[14px] mt-1 mb-1" style={{ color: SOFT }}>
            {en ? `Wholesale S/ ${num(en, r.wholesale, 2)} per kg. On the shelf: ` : `Mayorista S/ ${num(en, r.wholesale, 2)} el kilo. En tienda: `}
            {r.stores.map(([s, p], i) => `${i ? ', ' : ''}${s} S/ ${num(en, p, 2)}`).join('')}.</p>}
        </div>
      ))}
      <p className="text-[13px] mt-3" style={{ color: SOFT }}>{en
        ? `How many times the wholesale price the supermarket charges per kilo. Touch a product to see each store. Wholesale: MIDAGRI, Lima markets. Shelf: store web sites, ${data.date}. The gap includes transport, losses, sorting and the store's margin.`
        : `Cuántas veces el precio mayorista cobra el supermercado por kilo. Toca un producto para ver cada tienda. Mayorista: MIDAGRI, mercados de Lima. Tienda: páginas web de los supermercados, ${data.date.split('-').reverse().join('/')}. La diferencia incluye transporte, mermas, selección y el margen de la tienda.`}</p>
    </div>
  );
}

/* ── Dengue by district: one department at a time, cases per 100 thousand this year ── */
const DBREAKS = [50, 200, 500, 1000, 2000, 4000];
const dClass = (v: number) => { if (!v) return 0; const i = DBREAKS.findIndex(b => v <= b); return i === -1 ? FRAMP.length - 1 : i + 1; };
const titleCase = (s: string) => s.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ').replace(/\b(De|Del|La|Las|Los|Y|El)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase());
export function DengueDistricts({ departments, en }: { departments: { key: string; name: string }[]; en: boolean }) {
  const region = useRegion();
  const [dep, setDep] = useState<string | null>(null);
  const [data, setData] = useState<{ meta: any; rows: any[][] } | null>(null);
  const [shape, setShape] = useState<{ w: number; h: number; districts: { prov: string; dist: string; d: string }[] } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const cur = dep ?? (region && departments.some(d => depKey(d.key) === region) ? departments.find(d => depKey(d.key) === region)!.key : departments[0]?.key);
  const [inc, setInc] = useState(false);
  useEffect(() => { fetch('/assets/data/dengue_districts.json').then(r => r.json()).then(j => setData({ meta: j.metadata, rows: j.rows })).catch(() => setData(null)); }, []);
  useEffect(() => { if (!cur) return; setShape(null); setSel(null); fetch(`/assets/geo/dist/${encodeURIComponent(cur)}.json`).then(r => r.json()).then(setShape).catch(() => setShape(null)); }, [cur]);
  const by = useMemo(() => {
    const m: Record<string, { prov: string; dist: string; cases: number; pop: number; inc: number; deaths: number }> = {};
    for (const r of data?.rows ?? []) if (r[0] === cur) m[`${r[1]}|${r[2]}`] = { prov: r[1], dist: r[2], cases: r[3], pop: r[4], inc: r[5], deaths: r[6] };
    return m;
  }, [data, cur]);
  if (!data) return null;
  // one measure for map and list at a time; by rate, districts with fewer than 20 cases are left out of the list (a handful of cases in a village gives a huge rate)
  const val = (r?: { cases: number; inc: number }) => r ? (inc ? r.inc ?? 0 : r.cases) : 0;
  const list = Object.values(by).filter(r => !inc || r.cases >= 20).sort((a, b) => val(b) - val(a));
  const top = list.slice(0, 8), maxc = Math.max(val(top[0]) || 1, 1);
  const breaks = inc ? DBREAKS : [20, 100, 300, 700, 1500, 3000];
  const cls = (v: number) => { let k = 0; while (k < breaks.length && v >= breaks[k]) k++; return k; };
  const s = sel ? by[sel] : null;
  const depName = departments.find(d => d.key === cur)?.name ?? cur;
  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,360px),minmax(0,1fr)] gap-8 items-start font-sans">
      <div>
        <select value={cur} onChange={e => setDep(e.target.value)} className="block w-full mb-3 rounded-lg px-3 py-2 text-base font-semibold bg-transparent" style={{ border: `1.5px solid ${INK}` }}>
          {[...departments].sort((a, b) => a.name.localeCompare(b.name, 'es')).map(d => <option key={d.key} value={d.key}>{d.name}</option>)}
        </select>
        <div className="flex gap-2 mb-3 text-[14px]">
          {[false, true].map(m => <button key={String(m)} onClick={() => setInc(m)} aria-pressed={inc === m} className="px-3 py-1 rounded-full font-semibold"
            style={{ background: inc === m ? INK : 'white', color: inc === m ? 'white' : INK, border: `1px solid ${inc === m ? INK : RULE}` }}>{m ? (en ? 'Per 100 thousand' : 'Por 100 mil habitantes') : (en ? 'Cases' : 'Casos')}</button>)}
        </div>
        {shape ? <svg viewBox={`0 0 ${shape.w} ${shape.h}`} className="w-full h-auto" role="img" aria-label={en ? `Dengue by district, ${depName}` : `Dengue por distrito, ${depName}`}>
          {shape.districts.map(z => { const k = `${z.prov}|${z.dist}`, v = by[k], on = sel === k;
            return <path key={k} d={z.d} fill={FRAMP[Math.min(FRAMP.length - 1, cls(val(v)))]} stroke={on ? INK : PAPER} strokeWidth={on ? 2 : 0.6}
              onPointerEnter={() => setSel(k)} onPointerDown={() => setSel(k)} style={{ cursor: 'pointer' }} />; })}
        </svg> : <div style={{ height: 300 }} />}
        <div className="flex items-center gap-1 mt-2 text-[12px]" style={{ color: SOFT }}>
          <span>0</span>{FRAMP.map(c => <span key={c} className="h-2.5 flex-1 rounded-sm" style={{ background: c }} />)}<span>{num(en, breaks[breaks.length - 1], 0)}+</span>
        </div>
        <p className="text-[12.5px] mt-1" style={{ color: SOFT }}>{inc ? (en ? `Cases per 100 thousand people in ${data.meta.year}` : `Casos por 100 mil habitantes en ${data.meta.year}`) : (en ? `Cases in ${data.meta.year}` : `Casos en ${data.meta.year}`)}</p>
      </div>
      <div className="min-w-0">
        <div className="mb-4 min-h-[86px]">
          {s ? <>
            <p className="text-[13px] uppercase tracking-[0.1em] font-bold" style={{ color: SOFT }}>{titleCase(s.prov)} · {depName}</p>
            <p style={{ fontFamily: SERIF, fontSize: '1.7rem', lineHeight: 1.15 }}>{titleCase(s.dist)}</p>
            <p className="text-[15px]">{en ? `${num(en, s.cases, 0)} cases in ${data.meta.year}, ${num(en, s.inc, 0)} per 100 thousand people` : `${num(en, s.cases, 0)} casos en ${data.meta.year}, ${num(en, s.inc, 0)} por 100 mil habitantes`}{s.deaths ? (en ? `, ${s.deaths} deaths` : `, ${s.deaths} ${s.deaths === 1 ? 'muerte' : 'muertes'}`) : ''}.</p>
          </> : <p className="text-[15px]" style={{ color: SOFT }}>{en ? 'Touch a district on the map.' : 'Toca un distrito en el mapa.'}</p>}
        </div>
        <p className="font-semibold text-[15px] mb-2">{inc ? (en ? `Highest rate in ${depName} (20 cases or more)` : `Mayor tasa en ${depName} (20 casos o más)`) : (en ? `Districts with most cases in ${depName}` : `Distritos con más casos en ${depName}`)}</p>
        {top.map(r => { const k = `${r.prov}|${r.dist}`;
          return <button key={k} onClick={() => setSel(k)} className="w-full grid grid-cols-[minmax(0,130px),1fr,64px] sm:grid-cols-[minmax(0,190px),1fr,72px] items-center gap-2 py-1 text-[15px] text-left rounded" style={sel === k ? { background: '#F3E3D9', fontWeight: 700 } : undefined}>
            <span className="truncate">{titleCase(r.dist)}{list.filter(o => o.dist === r.dist).length > 1 && <span style={{ color: SOFT }}> ({titleCase(r.prov)})</span>}</span>
            <span className="h-3 rounded-sm" style={{ width: `${Math.max(2, (100 * val(r)) / maxc)}%`, background: TERRA }} />
            <span className="text-right tabular-nums">{num(en, val(r), 0)}</span></button>; })}
        <p className="text-[12.5px] mt-3" style={{ color: SOFT }}>{en ? `Confirmed and probable cases up to week ${data.meta.cut_week}, CDC-MINSA.` : `Casos confirmados y probables hasta la semana ${data.meta.cut_week}, CDC-MINSA.`}</p>
      </div>
    </div>
  );
}

/* ── This coastal El Niño beside the past ones, on one calendar (January of the year the warming began onward) ── */
export interface NinoEvents { last_week: string; last_month?: string; events: { y0: number; label: string; points: [number, number][]; peak: number | null; current: boolean }[] }
const NINO_COLORS = ['#B59AC0', '#8AA8C8', '#9BB58A', '#C9A46A'];
export function NinoOverlay({ data, en }: { data: NinoEvents; en: boolean }) {
  const [hi, setHi] = useState<number | null>(null);
  const W = 720, H = 320, L = 34, R = 10, T = 14, B = 30;
  const all = data.events.flatMap(e => e.points.map(p => p[1]));
  const lo = Math.floor(Math.min(-1, ...all)), top = Math.ceil(Math.max(...all) + 0.3);
  const x = (w: number) => L + (w / 104.3) * (W - L - R), y = (v: number) => T + ((top - v) / (top - lo)) * (H - T - B);
  const path = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  const past = data.events.filter(e => !e.current);
  const color = (e: NinoEvents['events'][number]) => e.current ? TERRA : NINO_COLORS[past.indexOf(e) % NINO_COLORS.length];
  const name = (e: NinoEvents['events'][number]) => e.current ? (en ? `${e.y0}, ongoing` : `${e.y0}, en curso`) : e.label;
  const MON = en ? ['Jan', 'Apr', 'Jul', 'Oct'] : ['ene', 'abr', 'jul', 'oct'];
  const cur = data.events.find(e => e.current);
  const ticks = []; for (let v = Math.ceil(lo); v <= top; v += 2) ticks.push(v);
  return (
    <div className="font-sans">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={en ? 'Sea temperature off northern Peru in past El Niño events' : 'Temperatura del mar frente al norte del Perú en Niños pasados'}>
        {ticks.map(v => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#BDB6AA' : RULE} strokeWidth={v === 0 ? 1.2 : 1} />
          <text x={L - 6} y={y(v) + 4} fontSize="12" fill={SOFT} textAnchor="end">{v > 0 ? `+${v}` : v}</text></g>)}
        {[0, 1].map(yr => [0, 13, 26, 39].map((w, k) => <text key={`${yr}-${k}`} x={x(yr * 52.15 + w)} y={H - 10} fontSize="12" fill={SOFT}>{MON[k]}{k === 0 ? (en ? ` yr ${yr + 1}` : ` año ${yr + 1}`) : ''}</text>))}
        <line x1={x(52.15)} x2={x(52.15)} y1={T} y2={H - B} stroke={RULE} strokeDasharray="0" />
        {data.events.map((e, i) => <path key={e.y0} d={path(e.points)} fill="none" stroke={color(e)} strokeWidth={e.current ? 3 : hi === i ? 2.6 : 1.8}
          opacity={hi === null || hi === i || e.current ? 1 : 0.35} strokeLinejoin="round" />)}
        {cur && cur.points.length > 0 && <circle cx={x(cur.points[cur.points.length - 1][0])} cy={y(cur.points[cur.points.length - 1][1])} r="5" fill={TERRA} stroke={PAPER} strokeWidth="2" />}
        <text x={L + 4} y={T + 12} fontSize="13" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
      </svg>
      <div className="flex flex-wrap gap-x-5 gap-y-2 mt-2 text-[14px]">
        {data.events.map((e, i) => <button key={e.y0} onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(null)} onClick={() => setHi(hi === i ? null : i)} className="flex items-center gap-2">
          <span className="inline-block w-5 h-[3px] rounded" style={{ background: color(e) }} />
          <span style={{ fontWeight: e.current ? 700 : 500 }}>{name(e)}</span>
          <span style={{ color: SOFT }}>{en ? 'peak' : 'máximo'} {e.peak != null ? `${e.peak > 0 ? '+' : ''}${num(en, e.peak, 1)} °C` : ''}</span></button>)}
      </div>
      <p className="text-[13px] mt-3" style={{ color: SOFT }}>{en
        ? `Degrees above or below normal in the Niño 1+2 region, off northern Peru, month by month from January of the year each warming began. Monthly averages, so every event is compared alike (a single week runs higher). NOAA CPC, against 1991-2020, up to ${data.last_month ?? data.last_week}.`
        : `Grados por encima o por debajo de lo normal en la región Niño 1+2, frente al norte del Perú, mes a mes desde enero del año en que empezó cada calentamiento. Promedios mensuales, para comparar todos los Niños por igual (una sola semana llega más alto). NOAA CPC, frente a 1991-2020, hasta ${data.last_month ? `${['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre'][+data.last_month.slice(5) - 1]} de ${data.last_month.slice(0, 4)}` : data.last_week}.`}</p>
    </div>
  );
}

/* ── What the quarter's GDP estimate stands on: months INEI has published, months still estimated ── */
export interface GdpMonths { quarter: string; value: number; typical_miss: number | null; months: { month: string; kind: 'official' | 'estimate' | 'projection' | 'pending'; value: number | null }[] }
export function GdpMonthsBox({ data, en }: { data: GdpMonths; en: boolean }) {
  const MES = en ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const kind = { official: en ? 'Published by INEI' : 'Publicado por el INEI', estimate: en ? 'Qhawarina estimate' : 'Estimación de Qhawarina', projection: en ? 'Projection, no data yet' : 'Proyección, aún sin datos', pending: en ? 'No data yet' : 'Todavía sin datos' };
  const n = data.months.filter(m => m.kind === 'official').length;
  return (
    <div className="font-sans">
      <div className="grid grid-cols-3 gap-3">
        {data.months.map(m => (
          <div key={m.month} className="rounded-xl px-4 py-3" style={{ background: m.kind === 'official' ? 'white' : 'transparent', border: `1.5px ${m.kind === 'official' ? 'solid' : 'dashed'} ${m.kind === 'official' ? INK : '#B9B2A6'}` }}>
            <p className="text-[13px] uppercase tracking-[0.1em] font-bold" style={{ color: SOFT }}>{MES[+m.month.slice(5) - 1]}</p>
            <p style={{ fontSize: '1.7rem', fontWeight: 650, lineHeight: 1.15, color: m.kind === 'official' ? INK : m.kind === 'pending' ? '#B9B2A6' : '#7D8392' }}>
              {m.value == null ? '–' : `${m.value > 0 ? '+' : ''}${num(en, m.value, 2)}%`}</p>
            <p className="text-[12.5px] leading-tight" style={{ color: SOFT }}>{kind[m.kind]}</p>
          </div>))}
      </div>
      <p className="text-[15px] mt-4">{en
        ? `The estimate of ${num(en, data.value, 2)}% for the quarter rests on ${n} official month${n === 1 ? '' : 's'}; the rest comes from indicators already released (electricity, cement, fishing, mining, taxes and others).`
        : `La estimación de ${num(en, data.value, 2)}% para el trimestre se apoya en ${n === 1 ? 'un mes oficial' : `${n} meses oficiales`}. El resto sale de indicadores que ya se publicaron (electricidad, cemento, pesca, minería, impuestos y otros).`}
        {data.typical_miss != null && (en ? ` With ${n} official month${n === 1 ? '' : 's'} the estimate has missed INEI's figure by ${num(en, data.typical_miss, 1)} points on average.` : ` Con ${n === 1 ? 'un mes oficial' : `${n} meses oficiales`}, la estimación se ha alejado en promedio ${num(en, data.typical_miss, 1)} puntos de la cifra del INEI.`)}</p>
      <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Each month against the same month a year earlier. The quarter is the average of its three months.' + (data.months.some(m => m.kind === 'projection') ? ' The month without data shows what it would need to grow for the quarter to reach the estimate.' : '') : 'Cada mes frente al mismo mes del año anterior. El trimestre es el promedio de sus tres meses.' + (data.months.some(m => m.kind === 'projection') ? ' El mes sin datos muestra cuánto tendría que crecer para que el trimestre llegue a la estimación.' : '')}</p>
    </div>
  );
}

/* ── What moved since the previous figure of each series, plus the official news of the day ── */
export function SinceYesterday({ items, en }: { items: { es: string; en: string; href?: string }[]; en: boolean }) {
  if (!items?.length) return null;
  return (
    <section className="font-sans" style={{ borderBottom: `1px solid ${RULE}` }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[14px]">
        <span className="text-[12px] uppercase tracking-[0.12em] font-bold" style={{ color: TERRA }}>{en ? 'What changed since yesterday' : 'Lo que cambió desde ayer'}</span>
        {items.map((x, i) => x.href
          ? <Link key={i} href={x.href} className="hover:underline underline-offset-4" style={{ color: INK }}>{en ? x.en : x.es}</Link>
          : <span key={i} style={{ color: INK }}>{en ? x.en : x.es}</span>)}
      </div>
    </section>
  );
}

/* ── Social conflicts registered by the Defensoría del Pueblo: a count from its monthly report, not an index ── */
export interface Conflicts { month: string; active: number; latent: number; total: number; dialogue: number | null; new: number | null; protests: number | null;
  active_year_ago: number | null; protests_year_ago: number | null; active_points: Point[]; protest_points: Point[] }
export function ConflictsBox({ data, en }: { data: Conflicts; en: boolean }) {
  const [which, setWhich] = useState<'active' | 'protests'>('active');
  const MES = en ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const mes = MES[+data.month.slice(5) - 1], d = data.active_year_ago != null ? data.active - data.active_year_ago : null;
  const cell = (v: number | null, l: string) => v == null ? null : (
    <div><p style={{ fontSize: '2rem', fontWeight: 650, lineHeight: 1.1 }}>{num(en, v, 0)}</p><p className="text-[13.5px] leading-tight" style={{ color: SOFT }}>{l}</p></div>);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr),minmax(0,1.3fr)] gap-10 items-start font-sans">
      <div>
        <p style={{ fontFamily: SERIF, fontSize: 'clamp(1.6rem, 3.4vw, 2.2rem)', lineHeight: 1.15 }} className="text-balance mb-3">
          {en ? `The Ombudsman registers ${num(en, data.active, 0)} active social conflicts` : `La Defensoría registra ${num(en, data.active, 0)} conflictos sociales activos`}
          {d != null && d !== 0 && (en ? `, ${num(en, Math.abs(d), 0)} ${d > 0 ? 'more' : 'fewer'} than a year earlier` : `, ${num(en, Math.abs(d), 0)} ${d > 0 ? 'más' : 'menos'} que hace un año`)}</p>
        <p className="text-[1.0625rem] mb-6">{en
          ? `In ${mes} ${data.new ?? 0} new conflicts emerged${data.protests != null ? ` and there were ${num(en, data.protests, 0)} collective protest actions` : ''}.`
          : `En ${mes} surgieron ${data.new ?? 0} conflictos nuevos${data.protests != null ? ` y hubo ${num(en, data.protests, 0)} acciones colectivas de protesta` : ''}.`}</p>
        <div className="grid grid-cols-3 gap-4 pt-4" style={{ borderTop: `1px solid ${RULE}` }}>
          {cell(data.active, en ? 'active' : 'activos')}
          {cell(data.dialogue, en ? 'in dialogue' : 'en diálogo')}
          {cell(data.new, en ? `new in ${mes}` : `nuevos en ${mes}`)}
        </div>
        <p className="text-[13px] mt-4" style={{ color: SOFT }}>{en
          ? `Defensoría del Pueblo, monthly social conflict report, ${mes} ${data.month.slice(0, 4)}. Besides the active ones it follows ${data.latent} latent conflicts. A count of its register: it changes when the Defensoría changes its criteria.`
          : `Defensoría del Pueblo, reporte mensual de conflictos sociales, ${mes} de ${data.month.slice(0, 4)}. Además de los activos sigue ${data.latent} conflictos latentes. Es un conteo de su registro: cambia cuando la Defensoría cambia de criterio.`}</p>
      </div>
      <div>
        <div className="flex gap-2 mb-3 text-[14px]">
          {(['active', 'protests'] as const).map(k => <button key={k} onClick={() => setWhich(k)} aria-pressed={which === k} className="px-3 py-1 rounded-full font-semibold"
            style={{ background: which === k ? INK : 'white', color: which === k ? 'white' : INK, border: `1px solid ${which === k ? INK : RULE}` }}>
            {k === 'active' ? (en ? 'Active conflicts' : 'Conflictos activos') : (en ? 'Protest actions' : 'Acciones de protesta')}</button>)}
        </div>
        <LiveChart id={`conflicts-${which}`} points={which === 'active' ? data.active_points : data.protest_points} en={en} dec={0} height={280} ranges={false}
          cite={{ what: which === 'active' ? (en ? 'Active social conflicts' : 'Conflictos sociales activos') : (en ? 'Collective protest actions in the month' : 'Acciones colectivas de protesta en el mes'), source: en ? 'Defensoría del Pueblo, monthly social conflict report' : 'Defensoría del Pueblo, reporte mensual de conflictos sociales' }} />
        <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Each month, since August 2018. Months without a downloaded report are joined by the line.' : 'Cada mes, desde agosto de 2018. Los meses sin reporte descargado quedan unidos por la línea.'}</p>
      </div>
    </div>
  );
}

/* ── Where the active conflicts are: number per province, from the case cards of the latest Defensoría report ── */
const CBREAKS = [1, 2, 3, 5];
const DEP_ES: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín' };
const depLabel = (k: string) => DEP_ES[k] ?? titleCase(k);
const CRAMP = ['#EFE9E1', '#F6D7BF', '#EFB38C', '#E08A5C', '#C65D3B'];
type CaseRow = { name: string; type: string | null; events: boolean; district: string | null };
export function ConflictsMap({ en }: { en: boolean }) {
  const region = useRegion();
  const [geo, setGeo] = useState<{ w: number; h: number; provinces: { u: string; dep: string; prov: string; d: string; c: [number, number] }[]; departments: { dep: string; d: string }[] } | null>(null);
  const [data, setData] = useState<{ metadata: any; provinces: Record<string, { dep: string; prov: string; n: number; cases: CaseRow[] }>; unplaced: any[] } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    fetch('/assets/geo/peru_provincias.json').then(r => r.json()).then(setGeo).catch(() => setGeo(null));
    fetch('/assets/data/conflicts_map.json').then(r => r.json()).then(setData).catch(() => setData(null));
  }, []);
  if (!geo || !data) return null;
  const P = data.provinces, m = data.metadata;
  const cls = (n: number) => { let k = 0; while (k < CBREAKS.length && n >= CBREAKS[k]) k++; return k; };
  const ranked = Object.entries(P).sort((a, b) => b[1].n - a[1].n || a[1].prov.localeCompare(b[1].prov));
  const mine = region ? ranked.filter(([, v]) => depKey(v.dep) === region) : [];
  const cur = sel ?? (mine[0]?.[0] ?? ranked[0]?.[0]);
  const s = cur ? P[cur] : null;
  const top = (mine.length ? mine : ranked).slice(0, 8), maxn = Math.max(top[0]?.[1].n ?? 1, 1);
  const MES = en ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const mes = MES[+m.month.slice(5) - 1], off = m.active - m.placed;
  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,420px),minmax(0,1fr)] gap-8 items-start font-sans">
      <div>
        <svg viewBox={`0 0 ${geo.w} ${geo.h}`} className="w-full h-auto" role="img" aria-label={en ? 'Active social conflicts by province' : 'Conflictos sociales activos por provincia'}>
          {geo.provinces.map(z => { const n = P[z.u]?.n ?? 0, on = cur === z.u;
            return <path key={z.u} d={z.d} fill={CRAMP[cls(n)]} stroke={PAPER} strokeWidth={0.6}
              onPointerEnter={() => n && setSel(z.u)} onPointerDown={() => n && setSel(z.u)} style={{ cursor: n ? 'pointer' : 'default' }} />; })}
          {geo.departments.map(z => <path key={z.dep} d={z.d} fill="none" pointerEvents="none"
            stroke={region && depKey(z.dep) === region ? INK : '#9A9184'} strokeWidth={region && depKey(z.dep) === region ? 2 : 0.8} />)}
          {cur && geo.provinces.filter(z => z.u === cur).map(z => <path key="sel" d={z.d} fill="none" stroke={INK} strokeWidth={2.2} pointerEvents="none" />)}
          {geo.provinces.filter(z => P[z.u]).map(z => <text key={`t${z.u}`} x={z.c[0]} y={z.c[1] + 4} textAnchor="middle" fontSize="11.5" fontWeight={700}
            fill={cls(P[z.u].n) >= 3 ? 'white' : INK} pointerEvents="none">{P[z.u].n}</text>)}
        </svg>
        <div className="flex items-center gap-3 mt-2 text-[12.5px] flex-wrap" style={{ color: SOFT }}>
          {[[0, en ? 'none' : 'ninguno'], [1, '1'], [2, '2'], [3, '3-4'], [4, en ? '5 or more' : '5 o más']].map(([k, l]) =>
            <span key={String(k)} className="flex items-center gap-1"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: CRAMP[k as number] }} />{l}</span>)}
        </div>
      </div>
      <div className="min-w-0">
        <div className="mb-5 min-h-[120px]">
          {s && <>
            <p className="text-[13px] uppercase tracking-[0.1em] font-bold" style={{ color: SOFT }}>{depLabel(s.dep)}</p>
            <p style={{ fontFamily: SERIF, fontSize: '1.7rem', lineHeight: 1.15 }}>{en ? `Province of ${titleCase(s.prov)}` : `Provincia de ${titleCase(s.prov)}`}</p>
            <p className="text-[15px] mb-2">{en ? `${s.n} active ${s.n === 1 ? 'conflict' : 'conflicts'}` : `${s.n} ${s.n === 1 ? 'conflicto activo' : 'conflictos activos'}`}</p>
            <ul className="text-[14.5px] space-y-1">
              {s.cases.map((c, i) => <li key={i} className="leading-snug">
                <span className="font-semibold">{c.name}</span>
                <span style={{ color: SOFT }}>{c.district ? ` · ${titleCase(c.district)}` : ''}{c.type ? ` · ${c.type.replace(/^Asuntos de /, en ? '' : 'asuntos de ').replace(/^Conflictos en /, '')}` : ''}{c.events ? '' : (en ? ' · no events this month' : ' · sin hechos en el mes')}</span></li>)}
            </ul>
          </>}
        </div>
        <p className="font-semibold text-[15px] mb-2">{mine.length ? (en ? `Provinces of ${depLabel(mine[0][1].dep)}` : `Provincias de ${depLabel(mine[0][1].dep)}`) : (en ? 'Provinces with most active conflicts' : 'Provincias con más conflictos activos')}</p>
        {top.map(([k, v]) => <button key={k} onClick={() => setSel(k)} className="w-full grid grid-cols-[minmax(0,150px),1fr,32px] sm:grid-cols-[minmax(0,220px),1fr,40px] items-center gap-2 py-1 text-[15px] text-left rounded"
          style={cur === k ? { background: '#F3E3D9', fontWeight: 700 } : undefined}>
          <span className="truncate">{titleCase(v.prov)}<span style={{ color: SOFT }}> ({depLabel(v.dep)})</span></span>
          <span className="h-3 rounded-sm" style={{ width: `${Math.max(4, (100 * v.n) / maxn)}%`, background: TERRA }} />
          <span className="text-right tabular-nums">{v.n}</span></button>)}
        <p className="text-[12.5px] mt-3" style={{ color: SOFT }}>{en
          ? `Defensoría del Pueblo, report ${m.report}, ${mes} ${m.month.slice(0, 4)}. Each case is placed where the report locates it, or by the place in its name. ${off} of the ${m.active} active conflicts are not on the map: they span several regions or the whole country, or the report gives only the department.`
          : `Defensoría del Pueblo, reporte ${m.report}, ${mes} de ${m.month.slice(0, 4)}. Cada caso va donde lo ubica el reporte, o por el lugar que lleva en su nombre. ${off} de los ${m.active} conflictos activos no están en el mapa: abarcan varias regiones o todo el país, o el reporte solo indica el departamento.`}</p>
      </div>
    </div>
  );
}
