'use client';

/* Several series on one axis, for series in the same unit (several income percentiles, for instance).
   Each line ends in its name, so colour is never the only way to tell them apart; the cursor reads every
   series at once. Downloads: the chart as PNG and all visible series as one CSV. */
import { useRef, useState } from 'react';
import { num } from '../lib/fmt';
import { downloadPng, saveBlob, type PngCaption } from './home/HomeLive';

export interface Series { key: string; label: string; color: string; values: (number | null)[]; dashed?: boolean }

const INK = '#2D3142', SOFT = '#5F605B', PAPER = '#FAF8F4';

export default function MultiLineChart({ x, series, en, dec = 0, pre = '', suf = '', height = 320, id, caption }:
  { x: string[]; series: Series[]; en: boolean; dec?: number; pre?: string; suf?: string; height?: number; id: string; caption?: PngCaption }) {
  const [hi, setHi] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  // keep only the stretch of x where at least one series has data
  series = series.map(s => ({ ...s, values: s.values.map(v => (v != null && Number.isFinite(v) ? v : null)) })); // non-finite values become gaps everywhere
  const has = x.map((_, i) => series.some(s => s.values[i] != null));
  const i0 = has.indexOf(true), i1 = has.lastIndexOf(true);
  if (i0 < 0 || i1 - i0 < 1) return null;
  const xs = x.slice(i0, i1 + 1);
  const ser = series.map(s => ({ ...s, v: s.values.slice(i0, i1 + 1) }));
  const n = xs.length;

  const W = 640, H = height, L = 6, R = 150, T = 18, B = 28;
  const all = ser.flatMap(s => s.v.filter((v): v is number => v != null && Number.isFinite(v)));
  const vmin = Math.min(...all), vmax = Math.max(...all);
  const lo = vmin >= 0 && vmin < vmax * 0.4 ? 0 : vmin - (vmax - vmin) * 0.08;
  const top0 = vmax + (vmax - lo) * 0.06;
  const top = top0 > lo ? top0 : lo + Math.max(1, Math.abs(lo) * 0.1); // a flat series still gets a positive range
  const X = (i: number) => L + (i / (n - 1)) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - lo) / (top - lo)) * (H - T - B);
  const fmt = (v: number) => `${pre}${num(en, v, suf.trim().startsWith('%') ? Math.max(dec, 2) : dec)}${suf}`;   // percentages always with two decimals (Carlos, 2026-12-18)
  const rawStep = (vmax - lo) / 4 || 1, mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= rawStep) ?? rawStep;
  const grid: number[] = [];
  for (let g = Math.ceil(lo / step) * step; g <= vmax && grid.length < 6; g += step) grid.push(g);

  const path = (v: (number | null)[]) => {
    let d = '', pen = false;
    v.forEach((y, i) => { if (y == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)},${Y(y).toFixed(1)} `; pen = true; });
    return d;
  };
  // end labels: at each series' last value, pushed apart so they never overlap
  const ends = ser.map(s => {
    let k = s.v.length - 1; while (k >= 0 && s.v[k] == null) k--;
    return { s, k, y: k >= 0 ? Y(s.v[k] as number) : 0 };
  }).filter(e => e.k >= 0).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
  const over = ends.length ? ends[ends.length - 1].y - (H - B - 4) : 0;
  if (over > 0) ends.forEach(e => { e.y -= over; });

  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * W;
    setHi(Math.max(0, Math.min(n - 1, Math.round(((sx - L) / (W - L - R)) * (n - 1)))));
  };
  const tipRows = hi === null ? [] : ser.filter(s => s.v[hi] != null).sort((a, b) => (b.v[hi] as number) - (a.v[hi] as number));
  const tipW = 200, tipH = 22 + tipRows.length * 18;
  const tipX = hi === null ? 0 : X(hi) + 12 + tipW > W - R + 60 ? X(hi) - 12 - tipW : X(hi) + 12;

  const csv = () => {
    const head = [en ? 'year' : 'anio', ...ser.map(s => `"${s.label.replace(/"/g, "'")}"`)].join(',');
    const rows = xs.map((d, i) => [d, ...ser.map(s => s.v[i] ?? '')].join(','));
    saveBlob(new Blob(['﻿' + [head, ...rows].join('\n') + '\n'], { type: 'text/csv;charset=utf-8' }), `qhawarina-${id}.csv`);
  };

  return (
    <div style={{ maxWidth: 1200 }}>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto touch-pan-y select-none" style={{ cursor: 'crosshair' }} role="img"
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHi(null)}
        aria-label={ser.map(s => `${s.label}: ${fmt(s.v[s.v.length - 1] ?? NaN)}`).join('. ')}>
        {grid.map(g => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={Y(g)} y2={Y(g)} stroke={INK} strokeOpacity="0.09" />
            <text x={L} y={Y(g) - 4} fontSize="11.5" fill={SOFT}>{num(en, g, 0)}</text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeOpacity="0.45" />
        {ser.map(s => <path key={s.key} d={path(s.v)} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />)}
        {ends.map(e => (
          <g key={e.s.key}>
            <circle cx={X(e.k)} cy={Y(e.s.v[e.k] as number)} r="4" fill={e.s.color} stroke={PAPER} strokeWidth="2" />
            <text x={W - R + 10} y={e.y + 4} fontSize="12.5" fill={INK}><tspan fontWeight="700">{fmt(e.s.v[e.k] as number)}</tspan> {e.s.label.length > 17 ? e.s.label.slice(0, 16) + '…' : e.s.label}</text>
          </g>
        ))}
        {hi !== null && <>
          <line x1={X(hi)} x2={X(hi)} y1={T} y2={H - B} stroke={INK} strokeOpacity="0.35" strokeDasharray="3 3" />
          {ser.map(s => s.v[hi] != null && <circle key={s.key} cx={X(hi)} cy={Y(s.v[hi] as number)} r="4" fill={s.color} stroke={PAPER} strokeWidth="2" />)}
          <g>
            <rect x={tipX} y={T} width={tipW} height={tipH} rx={8} fill="white" stroke={INK} strokeOpacity="0.2" />
            <text x={tipX + 10} y={T + 16} fontSize="12.5" fontWeight="700" fill={INK}>{xs[hi]}</text>
            {tipRows.map((s, j) => (
              <g key={s.key}>
                <rect x={tipX + 10} y={T + 26 + j * 18} width={10} height={3} fill={s.color} />
                <text x={tipX + 26} y={T + 32 + j * 18} fontSize="12" fill={INK}>{s.label.length > 18 ? s.label.slice(0, 17) + '…' : s.label}</text>
                <text x={tipX + tipW - 10} y={T + 32 + j * 18} fontSize="12" fontWeight="700" fill={INK} textAnchor="end">{fmt(s.v[hi] as number)}</text>
              </g>
            ))}
          </g>
        </>}
        {[0, Math.floor((n - 1) / 2), n - 1].map(i => (
          <text key={i} x={X(i)} y={H - 8} fontSize="12.5" fill={SOFT} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{xs[i]}</text>
        ))}
        <text x={W - 4} y={H - 8} fontSize="11" fontWeight="700" fill="#C65D3E" opacity="0.8" textAnchor="end">qhawarina.pe</text>
      </svg>
      <p className="text-[13px] mt-1 flex gap-3 justify-end" style={{ color: SOFT }}>
        <span>{en ? 'Download:' : 'Descargar:'}</span>
        <button className="underline underline-offset-4 hover:opacity-80" onClick={() => { setHi(null); requestAnimationFrame(() => ref.current && downloadPng(ref.current, id, W, H, caption)); }}>{en ? 'image (PNG)' : 'imagen (PNG)'}</button>
        <button className="underline underline-offset-4 hover:opacity-80" onClick={csv}>{en ? 'data (CSV)' : 'datos (CSV)'}</button>
      </p>
    </div>
  );
}
