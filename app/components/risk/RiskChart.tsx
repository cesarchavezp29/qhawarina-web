'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { downloadPng, saveBlob } from '../home/HomeLive';
import { num } from '../../lib/fmt';

export interface Mark { d: string; es: string; en: string; textEs: string; textEn: string }
interface Row { d: string; v: number; m: number | null }
const INK = '#2D3142', SOFT = '#5F605B', PAPER = '#FAF8F4', RULE = '#E4DED5';
const ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const t = (iso: string) => Date.parse(`${iso}T12:00:00Z`);
const short = (iso: string, en: boolean) => { const [, m, d] = iso.split('-').map(Number); return en ? `${EN[m - 1]} ${d}` : `${d} ${ES[m - 1]}`; };

/* Lines of at most n characters, broken between words. */
const wrap = (s: string, n: number) => s.split(' ').reduce<string[]>((a, w) => {
  const l = a[a.length - 1];
  if (l && (l + ' ' + w).length <= n) a[a.length - 1] = `${l} ${w}`; else a.push(w);
  return a;
}, []);

type Box = { x0: number; x1: number; y0: number; y1: number };
/* The thin line that joins a name to its day, and whether it runs over another name. */
const guide = (b: Box, px: number, py: number) => px < b.x0 || px > b.x1
  ? { x1: px + (px < b.x0 ? 6 : -6), y1: py, x2: px < b.x0 ? b.x0 - 1 : b.x1 + 1, y2: (b.y0 + b.y1) / 2 }
  : { x1: px, y1: py - 5, x2: Math.max(b.x0 + 6, Math.min(b.x1 - 6, px)), y2: b.y1 + 3 };
const STEPS = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1];
const cuts = (g: ReturnType<typeof guide>, b: Box) => STEPS.some(k => { const x = g.x1 + k * (g.x2 - g.x1), y = g.y1 + k * (g.y2 - g.y1); return x > b.x0 && x < b.x1 && y > b.y0 - 2 && y < b.y1 + 2; });
type Line = ReturnType<typeof guide>;
const side = (g: Line, x: number, y: number) => Math.sign((g.x2 - g.x1) * (y - g.y1) - (g.y2 - g.y1) * (x - g.x1));
const cross = (a: Line, b: Line) => side(a, b.x1, b.y1) !== side(a, b.x2, b.y2) && side(b, a.x1, a.y1) !== side(b, a.x2, a.y2);

/* One risk index: the value of each day (thin) and its seven-day average (thick), with the events behind the peaks named on
   the chart. Names are placed by the component: over the line, and higher when two would touch. On narrow screens
   the peaks carry the number of their entry in the text under the chart. */
export default function RiskChart({ rows, marks, color, id, title, en }: { rows: Row[]; marks: Mark[]; color: string; id: string; title: string; en: boolean }) {
  const [span, setSpan] = useState(0);
  const [hi, setHi] = useState<number | null>(null);
  const [W, setW] = useState(1100);
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => { if (e.contentRect.width) setW(Math.max(300, Math.round(e.contentRect.width))); });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  const from = span ? new Date(t(rows[rows.length - 1].d) - span * 864e5).toISOString().slice(0, 10) : '';
  const R = rows.filter(r => r.d >= from);
  const wide = W >= 1000;
  const H = wide ? 450 : 300, L = 4, right = 62, B = 26;
  const t0 = t(R[0].d), t1 = t(R[R.length - 1].d);
  const x = (d: string) => L + ((t(d) - t0) / (t1 - t0)) * (W - L - right);
  const max = Math.max(...R.map(r => r.v), 120);
  const step = [50, 100, 200, 500].find(s => max / s <= 5) ?? 500;
  const inside = marks.filter(m => R.some(r => r.d === m.d));

  // names on the chart: each goes over the highest point the line reaches beneath it, then up until it touches no other
  const T = wide ? 66 : 34;
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  type Name = Box & { m: Mark; lines: string[]; cx: number; px: number; py: number };
  const val = (m: Mark) => R.find(r => r.d === m.d)!.v;
  const tops = inside.map(m => ({ x: x(m.d) }));
  const place = (order: Mark[]) => {
    const placed: Name[] = [];
    let total = 0, worst: Mark | null = null, most = 0;
    for (const m of order) {
      const lines = wrap(en ? m.en : m.es, 17), w = Math.max(...lines.map(l => l.length)) * 6.7 + 8, h = lines.length * 15;
      const px = x(m.d), py = y(val(m));
      let best: Name | null = null, cost = Infinity;
      for (let shift = -165; shift <= 165; shift += 15) {
        const cx = Math.max(w / 2 + 2, Math.min(W - right + 6 - w / 2, px + shift));
        const under = R.filter(r => Math.abs(x(r.d) - cx) <= w / 2 + 3).map(r => y(r.v));
        const beside = Math.abs(cx - px) > w / 2 + 6;   // next to its peak a name may sit lower than the peak
        for (let y1 = Math.min(beside ? py + 10 : py, ...under) - (beside ? 0 : 10); y1 - h >= 2; y1 -= 5) {
          const b = { x0: cx - w / 2, x1: cx + w / 2, y0: y1 - h, y1, cx, m, lines, px, py };
          let c = Math.max(0, py - y1) + Math.abs(cx - px) * 0.4;
          if (c >= cost) { if (y1 < py) break; continue; }
          const g = guide(b, px, py);
          // a guide should not run over another guide, nor over another peak
          c += 80 * placed.filter(p => cross(g, guide(p, p.px, p.py))).length + 80 * tops.filter(q => q.x !== px && (q.x - g.x1) * (q.x - g.x2) < 0).length;
          if (c >= cost) continue;
          const clash = placed.some(p => (b.x0 < p.x1 + 6 && b.x1 > p.x0 - 6 && b.y0 < p.y1 + 4 && b.y1 > p.y0 - 4)
            || cuts(guide(b, px, py), p) || cuts(guide(p, p.px, p.py), b));
          if (!clash) { best = b; cost = c; }
        }
      }
      if (best) placed.push(best);
      const c = best ? cost ** 1.5 : 1e5;
      total += c;
      if (c > most && m !== order[0]) { most = c; worst = m; }
    }
    return { placed, total, worst };
  };
  // the names are placed one after another, so the order matters: from three starting orders, the name that ended up
  // farthest from its day goes first in the next try, and the best result stays
  const placed = useMemo(() => {
    if (!wide) return [];
    const byDay = [...inside].sort((a, b) => a.d.localeCompare(b.d));
    let best = place(byDay);
    for (const start of [byDay, [...inside].sort((a, b) => val(b) - val(a)), [...byDay].reverse()]) {
      let order = start;
      for (let k = 0; k < 8; k++) {
        const now = place(order);
        if (now.total < best.total) best = now;
        if (!now.worst) break;
        order = [now.worst, ...order.filter(m => m !== now.worst)];
      }
    }
    return best.placed;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, span, en, rows, marks]);

  const line = (f: (r: Row) => number | null) => R.map(r => [r.d, f(r)] as const).filter(p => p[1] != null)
    .map(([d, v], i) => `${i ? 'L' : 'M'}${x(d).toFixed(1)},${y(v as number).toFixed(1)}`).join(' ');
  const last = [...R].reverse().find(r => r.m != null) ?? R[R.length - 1];
  const lastV = last.m ?? last.v;
  const months = R.map(r => r.d.slice(0, 7)).filter((m, i, a) => a.indexOf(m) === i).map(m => `${m}-01`).filter(d => t(d) >= t0 && x(d) < W - right - 14);
  const move = (e: React.PointerEvent) => {
    const b = ref.current!.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W;
    let k = 0; R.forEach((r, i) => { if (Math.abs(x(r.d) - px) < Math.abs(x(R[k].d) - px)) k = i; });
    setHi(k);
  };
  const cur = hi == null ? null : R[Math.min(hi, R.length - 1)];
  const tip = cur && `${short(cur.d, en)} · ${en ? 'day' : 'día'} ${num(en, Math.round(cur.v))}${cur.m == null ? '' : ` · ${en ? '7 days' : '7 días'} ${num(en, Math.round(cur.m))}`}`;
  const tipW = 206, tipX = cur ? Math.max(2, Math.min(W - tipW - 2, x(cur.d) - tipW / 2)) : 0;
  const csv = () => saveBlob(new Blob(['\ufeff' + [en ? 'date,day,seven_day_average' : 'fecha,dia,promedio_siete_dias', ...R.map(r => `${r.d},${r.v},${r.m ?? ''}`)].join('\n') + '\n'], { type: 'text/csv;charset=utf-8' }), `qhawarina-${id}.csv`);
  const png = () => { setHi(null); requestAnimationFrame(() => ref.current && downloadPng(ref.current, id, W, H, { title, note: en ? 'Average from March to November 2026 = 100. Thin line: each day. Thick line: seven-day average. Source: Qhawarina, with news from Peruvian media.' : 'Promedio de marzo a noviembre de 2026 = 100. Línea delgada: cada día. Línea gruesa: promedio de siete días. Fuente: Qhawarina, con noticias de medios peruanos.' })); };

  return (
    <div style={{ maxWidth: 1200 }}>
      <div className="flex flex-wrap gap-1.5 mb-2" role="group" aria-label={en ? 'Period' : 'Periodo'}>
        {([[0, en ? 'Since March' : 'Desde marzo'], [90, en ? '3 months' : '3 meses'], [30, en ? '1 month' : '1 mes']] as [number, string][]).map(([n, l]) => (
          <button key={n} aria-pressed={span === n} onClick={() => { setSpan(n); setHi(null); }} className="text-sm px-3 py-1.5 rounded-full font-semibold transition-colors"
            style={{ background: span === n ? INK : 'transparent', color: span === n ? 'white' : SOFT, border: `1px solid ${span === n ? INK : RULE}` }}>{l}</button>
        ))}
      </div>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full font-sans h-auto touch-pan-y select-none" style={{ cursor: 'crosshair' }} role="img"
        aria-label={`${title}. ${en ? 'Seven-day average' : 'Promedio de siete días'}: ${num(en, Math.round(lastV))}`}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHi(null)}>
        {Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step).map(g => (
          <g key={g}>
            <line x1={L} x2={W - right} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity={g ? 0.09 : 0.45} />
            {Math.abs(y(g) - y(lastV)) > 15 && Math.abs(y(g) - y(100)) > 15 && <text x={W - right + 10} y={y(g) + 4} fontSize="13" fill={SOFT}>{num(en, g)}</text>}
          </g>
        ))}
        <line x1={L} x2={W - right} y1={y(100)} y2={y(100)} stroke={INK} strokeOpacity="0.55" />
        {Math.abs(y(100) - y(lastV)) > 15 && <text x={W - right + 10} y={y(100) + 4} fontSize="13" fill={SOFT}>100</text>}
        <path d={line(r => r.v)} fill="none" stroke={color} strokeWidth="1.3" strokeOpacity="0.5" strokeLinejoin="round" />
        <path d={line(r => r.m)} fill="none" stroke={color} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
        {placed.map(p => (
          <g key={p.m.d}>
            {(p.py - p.y1 > 16 || Math.max(p.x0 - p.px, p.px - p.x1) > 16) && <line {...guide(p, p.px, p.py)} stroke={INK} strokeOpacity="0.35" />}
            {p.lines.map((l, i) => <text key={i} x={p.cx} y={p.y0 + 12 + i * 15} fontSize="12.5" fill={INK} textAnchor="middle">{l}</text>)}
          </g>
        ))}
        {inside.map(m => {
          const px = x(m.d), py = y(R.find(r => r.d === m.d)!.v);
          return <g key={m.d}>
            <circle cx={px} cy={py} r={4} fill={color} stroke={PAPER} strokeWidth="1.5" />
            {!wide && <text x={Math.max(8, px)} y={py - 8} fontSize="12.5" fontWeight="700" fill={INK} textAnchor="middle" stroke={PAPER} strokeWidth="3" paintOrder="stroke">{marks.indexOf(m) + 1}</text>}
          </g>;
        })}
        <circle cx={x(last.d)} cy={y(lastV)} r="5.5" fill={color} stroke={PAPER} strokeWidth="2.5" />
        <text x={x(last.d) + 10} y={y(lastV) + 5} fontSize="15" fontWeight="700" fill={INK}>{num(en, Math.round(lastV))}</text>
        {months.filter((_, i) => wide || i % 2 === 0).map(d => <text key={d} x={x(d)} y={H - 7} fontSize="13" fill={SOFT} textAnchor="middle">{(en ? EN : ES)[Number(d.slice(5, 7)) - 1]}</text>)}
        {cur && <g>
          <line x1={x(cur.d)} x2={x(cur.d)} y1={28} y2={H - B} stroke={INK} strokeOpacity="0.35" />
          <circle cx={x(cur.d)} cy={y(cur.v)} r="4.5" fill={color} stroke={PAPER} strokeWidth="2" />
          <rect x={tipX} y={2} width={tipW} height={26} rx={13} fill={INK} />
          <text x={tipX + tipW / 2} y={20} fontSize="13" fill="white" textAnchor="middle" fontWeight="600">{tip}</text>
        </g>}
      </svg>
      <p className="text-[14px] mt-2 flex flex-wrap items-center gap-x-6 gap-y-1" style={{ color: SOFT }}>
        <span className="inline-flex items-center gap-2"><svg width="26" height="8" aria-hidden="true"><line x1="0" x2="26" y1="4" y2="4" stroke={color} strokeWidth="1.3" strokeOpacity="0.6" /></svg>{en ? 'Each day' : 'Cada día'}</span>
        <span className="inline-flex items-center gap-2"><svg width="26" height="8" aria-hidden="true"><line x1="0" x2="26" y1="4" y2="4" stroke={color} strokeWidth="3.2" /></svg>{en ? 'Seven-day average' : 'Promedio de siete días'}</span>
        <span>{en ? 'Download:' : 'Descargar:'} <button className="underline underline-offset-4 hover:opacity-80" onClick={png}>{en ? 'image (PNG)' : 'imagen (PNG)'}</button>{' '}
          <button className="underline underline-offset-4 hover:opacity-80 ml-2" onClick={csv}>{en ? 'data (CSV)' : 'datos (CSV)'}</button></span>
      </p>
    </div>
  );
}
