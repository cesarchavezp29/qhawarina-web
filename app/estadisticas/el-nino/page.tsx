'use client';
import { useChartWidth } from '@/app/components/useChartWidth';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { motion, MotionConfig } from 'framer-motion';
import PageSkeleton from '../../components/PageSkeleton';
import SeaLoop from '../../components/home/SeaLoop';

interface Frame { date: string; values: (number | null)[] }
interface SstData {
  metadata: { last_date: string; generated_at: string };
  grid: { lat_north: number; lat_south: number; lon_west: number; lon_east: number; n_lat: number; n_lon: number; step: number };
  nino12_box: { lat: [number, number]; lon: [number, number] };
  frames: Frame[];
  nino12: { latest: number; change_7d: number | null; change_30d: number | null; mean_30d: number; series: { date: string; anom: number }[] };
}
type Ring = number[][];

const INK = '#2D3142', TERRA = '#C65D3E', TEAL_TEXT = '#1F776C', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FFFCF7', LAND = '#F1ECE3';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONO = 'var(--font-mono, ui-monospace, monospace)';
const EASE = [0.22, 1, 0.36, 1] as const;
const CITIES = [
  { name: 'Lima', lat: -12.05, lon: -77.04 }, { name: 'Piura', lat: -5.19, lon: -80.63 },
  { name: 'Chiclayo', lat: -6.77, lon: -79.84 }, { name: 'Trujillo', lat: -8.11, lon: -79.03 },
  { name: 'Arequipa', lat: -16.4, lon: -71.54 }, { name: 'Tumbes', lat: -3.57, lon: -80.45 },
];

// Diverging scale: cool blues below normal, warm paper at zero, reds above. One hue per side.
const STOPS: [number, [number, number, number]][] = [
  [-1, [33, 102, 172]], [-0.5, [146, 197, 222]], [0, [250, 246, 238]],
  [0.25, [253, 219, 180]], [0.5, [244, 165, 110]], [0.75, [205, 84, 56]], [1, [122, 20, 28]],
];
function color(t: number): [number, number, number] {
  const x = Math.max(-1, Math.min(1, t));
  for (let i = 1; i < STOPS.length; i++) {
    if (x <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i];
      const f = (x - a) / (b - a);
      return [0, 1, 2].map(k => Math.round(ca[k] + f * (cb[k] - ca[k]))) as [number, number, number];
    }
  }
  return STOPS[STOPS.length - 1][1];
}

const RELIEF = { lat_north: 2.5167, lat_south: -20.5167, lon_west: -95.5167, lon_east: -67.9833 };   // box of /assets/geo/relief_peru.png (scripts/build_relief.py)
function SeaMap({ data, frame, scale, isEn, fmt }: { data: SstData; frame: Frame; scale: number; isEn: boolean; fmt: (v: number) => string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [rings, setRings] = useState<Ring[]>([]);
  const [hover, setHover] = useState<{ x: number; y: number; lat: number; lon: number; v: number | null } | null>(null);
  const g = data.grid;
  const W = 720, H = Math.round(W * (g.n_lat / g.n_lon));
  const px = (lon: number) => ((lon - (g.lon_west - g.step / 2)) / (g.n_lon * g.step)) * W;
  const py = (lat: number) => (((g.lat_north + g.step / 2) - lat) / (g.n_lat * g.step)) * H;

  useEffect(() => {
    Promise.all(['peru_departamental', 'peru_neighbors'].map(f => fetch(`/assets/geo/${f}.geojson`).then(r => r.ok ? r.json() : { features: [] })))
      .then(sets => {
        const out: Ring[] = [];
        sets.forEach(fc => fc.features.forEach((ft: any) => {
          const polys = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
          polys.forEach((p: Ring[]) => out.push(p[0]));
        }));
        setRings(out);
      }).catch(() => setRings([]));
  }, []);

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const off = document.createElement('canvas'); off.width = g.n_lon; off.height = g.n_lat;
    const octx = off.getContext('2d')!; const img = octx.createImageData(g.n_lon, g.n_lat);
    frame.values.forEach((v, i) => {
      const [r, gg, b] = v == null ? [241, 236, 227] : color(v / scale);
      img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
    });
    octx.putImageData(img, 0, 0);
    const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(off, 0, 0, c.width, c.height);
  }, [frame, scale, g.n_lat, g.n_lon]);

  const path = useMemo(() => rings.map(r => r.map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join('') + 'Z').join(''), [rings]); // eslint-disable-line react-hooks/exhaustive-deps
  const box = data.nino12_box;
  const pick = (cx: number, cy: number, el: HTMLDivElement) => {
    const b = el.getBoundingClientRect();
    const fx = (cx - b.left) / b.width, fy = (cy - b.top) / b.height;
    const col = Math.max(0, Math.min(g.n_lon - 1, Math.floor(fx * g.n_lon))), row = Math.max(0, Math.min(g.n_lat - 1, Math.floor(fy * g.n_lat)));
    setHover({ x: fx * 100, y: fy * 100, lat: g.lat_north - row * g.step, lon: g.lon_west + col * g.step, v: frame.values[row * g.n_lon + col] });
  };
  return (
    <div className="relative rounded-2xl overflow-hidden touch-pan-y" style={{ border: `1px solid ${RULE}`, aspectRatio: `${W} / ${H}`, background: LAND }}
      onMouseMove={e => pick(e.clientX, e.clientY, e.currentTarget)} onMouseLeave={() => setHover(null)}
      onTouchStart={e => pick(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget)}>
      <canvas ref={canvas} width={W} height={H} className="absolute inset-0 w-full h-full" />
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full pointer-events-none">
        <image href="/assets/geo/relief_peru.png" x={px(RELIEF.lon_west)} y={py(RELIEF.lat_north)} width={px(RELIEF.lon_east) - px(RELIEF.lon_west)} height={py(RELIEF.lat_south) - py(RELIEF.lat_north)} preserveAspectRatio="none" />
        <path d={path} fill="none" stroke="#8F8676" strokeWidth="0.7" />
        <text x={W - 10} y={H - 12} fontSize="14" fontWeight="700" fill="#C65D3E" textAnchor="end" stroke="#FFFCF7" strokeWidth="3" paintOrder="stroke">qhawarina.pe</text>
        <rect x={px(box.lon[0])} y={py(box.lat[1])} width={px(box.lon[1]) - px(box.lon[0])} height={py(box.lat[0]) - py(box.lat[1])}
          fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="5 4" />
        <text x={px(box.lon[0]) + 6} y={py(box.lat[1]) + 15} fontSize="12" fontWeight="700" fill={INK}>{isEn ? 'Niño 1+2 region' : 'Región Niño 1+2'}</text>
        {CITIES.map(c => (
          <g key={c.name}>
            <circle cx={px(c.lon)} cy={py(c.lat)} r="3" fill={INK} stroke={PAPER} strokeWidth="1.2" />
            <text x={px(c.lon) + 6} y={py(c.lat) + 4} fontSize="12.5" fill={INK} fontWeight="600">{c.name}</text>
          </g>
        ))}
      </svg>
      {hover && (
        <>
          <div className="absolute w-3 h-3 rounded-full pointer-events-none" style={{ left: `${hover.x}%`, top: `${hover.y}%`, transform: 'translate(-50%,-50%)', border: `2px solid ${INK}`, background: 'rgba(255,255,255,.5)' }} />
          <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
            style={{ left: `${hover.x}%`, top: `${hover.y}%`, transform: `translate(${hover.x > 60 ? '-108%' : '14px'}, ${hover.y > 70 ? '-110%' : '10px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
            <div style={{ color: MUTED }}>{Math.abs(hover.lat).toFixed(1)}°{hover.lat <= 0 ? 'S' : 'N'}, {Math.abs(hover.lon).toFixed(1)}°O</div>
            {hover.v == null
              ? <div className="font-semibold">{isEn ? 'Land' : 'Tierra'}</div>
              : <div className="text-base font-bold" style={{ color: hover.v >= 0 ? TERRA : '#2166AC' }}>{fmt(hover.v)} °C</div>}
          </div>
        </>
      )}
    </div>
  );
}

function SeriesChart({ series, loc, fmt, isEn }: { series: { date: string; anom: number }[]; loc: string; fmt: (v: number) => string; isEn: boolean }) {
  const [chartRef,W] = useChartWidth();
  const H = 260, L = 44, R = 70, T = 14, B = 28;
  const [hover, setHover] = useState<number | null>(null);
  const lo = -2, hi = 8;                                    // fixed, with zero always in view
  const ma = series.map((_, i) => { const w = series.slice(Math.max(0, i - 6), i + 1); return w.reduce((a, p) => a + p.anom, 0) / w.length; });
  const x = (i: number) => L + (i / (series.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (H - T - B);
  const daily = series.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s.anom).toFixed(1)}`).join(' ');
  const smooth = ma.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${smooth} L${x(series.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [-2, 0, 2, 4, 6, 8];
  const months = series.map((s, i) => ({ s, i })).filter(({ s }) => s.date.endsWith('-01'));
  const marks = months.filter((_, k) => k % Math.max(1, Math.ceil(months.length / Math.max(2,Math.floor((W-L-R)/68)))) === 0);
  const lastMa = ma[ma.length - 1];
  const h = hover != null ? series[hover] : null;
  const pick = (cx: number, el: SVGSVGElement) => {
    const b = el.getBoundingClientRect();
    setHover(Math.max(0, Math.min(series.length - 1, Math.round((((cx - b.left) / b.width) * W - L) / (W - L - R) * (series.length - 1)))));
  };
  return (
    <div className="relative">
      <svg ref={chartRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" role="img" onMouseLeave={() => setHover(null)}
        onMouseMove={e => pick(e.clientX, e.currentTarget)} onTouchStart={e => pick(e.touches[0].clientX, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.currentTarget)}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? INK : '#DDD7CD'} strokeWidth={t === 0 ? 1.5 : 1} strokeOpacity={t === 0 ? 0.7 : 1} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="12.5" fill={MUTED}>{t > 0 ? `+${t}` : t < 0 ? `−${-t}` : '0'}</text>
          </g>
        ))}
        <text x={L + 6} y={y(0) + 14} fontSize="12.5" fill={INK} opacity="0.75">{isEn ? 'Usual temperature' : 'Temperatura habitual'}</text>
        {marks.map(({ s, i }) => (
          <text key={s.date} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12.5" fill={MUTED}>
            {new Date(`${s.date}T12:00:00`).toLocaleDateString(loc, { month: 'short', year: '2-digit' }).replace('.', '')}
          </text>
        ))}
        <path d={area} fill={TERRA} opacity="0.08" />
        <path d={daily} fill="none" stroke={TERRA} strokeWidth="1" opacity="0.4" strokeLinejoin="round" />
        <path d={smooth} fill="none" stroke={TERRA} strokeWidth="2.75" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(series.length - 1)} cy={y(lastMa)} r="4.5" fill={TERRA} stroke={PAPER} strokeWidth="2" />
        {!h && <text x={x(series.length - 1) + 9} y={y(lastMa) + 4} fontSize="12.5" fontWeight="700" fill={TERRA}>{fmt(lastMa)} °C</text>}
        {h && hover != null && <g pointerEvents="none"><line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke={INK} opacity="0.3" /><circle cx={x(hover)} cy={y(ma[hover])} r="5" fill={PAPER} stroke={TERRA} strokeWidth="2.5" /></g>}
      </svg>
      {h && hover != null && (
        <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
          style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(ma[hover]) / H) * 100}%`, transform: `translate(${x(hover) > W * 0.6 ? '-110%' : '12px'}, -120%)`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
          <div style={{ color: MUTED }}>{new Date(`${h.date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <div className="text-base font-bold" style={{ color: TERRA }}>{fmt(ma[hover])} °C <span className="text-xs font-normal" style={{ color: MUTED }}>{isEn ? '7-day average' : 'promedio de 7 días'}</span></div>
          <div style={{ color: MUTED }}>{isEn ? 'That day' : 'Ese día'}: {fmt(h.anom)} °C</div>
        </div>
      )}
      <div className="flex flex-wrap gap-x-5 text-xs mt-2 ml-11" style={{ color: MUTED }}>
        <span className="inline-flex items-center gap-1.5"><svg width="24" height="8"><line x1="0" y1="4" x2="24" y2="4" stroke={TERRA} strokeWidth="2.75" /></svg>{isEn ? '7-day average' : 'Promedio de 7 días'}</span>
        <span className="inline-flex items-center gap-1.5"><svg width="24" height="8"><line x1="0" y1="4" x2="24" y2="4" stroke={TERRA} strokeWidth="1" opacity="0.5" /></svg>{isEn ? 'Daily value' : 'Valor diario'}</span>
      </div>
    </div>
  );
}

export default function ElNinoPage() {
  const isEn = useLocale() === 'en';
  const loc = isEn ? 'en-US' : 'es-PE';
  const [data, setData] = useState<SstData | null>(null);
  const [failed, setFailed] = useState(false);
  const [idx, setIdx] = useState(0);
  const [held, setHeld] = useState(false);   // the film runs by itself and stops while the reader inspects the map

  useEffect(() => {
    fetch(`/assets/data/sst_anomaly_map.json?v=${Date.now()}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: SstData) => { if (!d?.frames?.length) throw new Error('shape'); setData(d); setIdx(d.frames.length - 1); })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (held || !data) return;
    const last = data.frames.length - 1;
    const t = setTimeout(() => setIdx(i => (i >= last ? 0 : i + 1)), idx >= last ? 3500 : 320);   // rests on today, then starts again
    return () => clearTimeout(t);
  }, [held, data, idx]);

  const nf = useMemo(() => new Intl.NumberFormat(isEn ? 'en-US' : 'es', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' }), [isEn]);
  const fmt = (v: number) => nf.format(v).replace('-', '−');
  const scale = (data as any)?.color_scale_max ?? 8;   // fixed scale: the same colour is the same anomaly every day

  if (failed) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#FAF8F4' }}>
      <p className="text-red-500 font-medium">{isEn ? 'Error loading data.' : 'Error cargando datos.'}</p>
    </div>
  );
  if (!data) return <PageSkeleton cards={2} />;

  const frame = data.frames[idx];
  const n = data.nino12;
  const day = (d: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(`${d}T12:00:00`).toLocaleDateString(loc, o);
  const warm = n.latest >= 0;
  const gradient = `linear-gradient(to right, ${[-1, -0.5, 0, 0.25, 0.5, 0.75, 1].map(t => `rgb(${color(t).join(',')})`).join(',')})`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen pb-14" style={{ backgroundColor: '#FAF8F4', color: INK }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <nav className="text-sm mb-8" style={{ color: MUTED }}>
            <Link href="/estadisticas" className="hover:underline">{isEn ? 'Statistics' : 'Estadísticas'}</Link>
          </nav>

          <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="mb-8">
            <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
              {isEn ? 'Qhawarina · El Niño watch' : 'Qhawarina · Vigilancia de El Niño'}
            </span>
            <h1 className="text-3xl sm:text-4xl mt-3 mb-2 text-balance" style={{ fontFamily: SERIF }}>
              {isEn ? 'How warm is the sea off Peru?' : '¿Qué tan caliente está el mar frente al Perú?'}
            </h1>
            <div className="leading-none my-3" style={{ fontFamily: SERIF, fontSize: 'clamp(4rem, 13vw, 7.5rem)', color: warm ? TERRA : '#2166AC', letterSpacing: '-0.02em' }}>
              {fmt(n.latest)} °C
            </div>
            <p className="text-base max-w-2xl" style={{ color: '#4A4E5C' }}>
              {isEn
                ? `${warm ? 'Above' : 'Below'} normal for this time of year in the Niño 1+2 region, off northern Peru and Ecuador, on ${day(data.metadata.last_date)}.`
                : `${warm ? 'Por encima' : 'Por debajo'} de lo normal para esta época en la región Niño 1+2, frente al norte del Perú y Ecuador, el ${day(data.metadata.last_date)}.`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px mt-6 rounded-2xl overflow-hidden" style={{ background: RULE, border: `1px solid ${RULE}` }}>
              {[
                { k: isEn ? 'Average of the last 30 days' : 'Promedio de los últimos 30 días', v: `${fmt(n.mean_30d)} °C`, c: INK },
                { k: isEn ? 'Change in 7 days' : 'Cambio en 7 días', v: n.change_7d == null ? '—' : `${fmt(n.change_7d)} °C`, c: (n.change_7d ?? 0) > 0 ? TERRA : TEAL_TEXT },
                { k: isEn ? 'Change in 30 days' : 'Cambio en 30 días', v: n.change_30d == null ? '—' : `${fmt(n.change_30d)} °C`, c: (n.change_30d ?? 0) > 0 ? TERRA : TEAL_TEXT },
              ].map(s => (
                <div key={s.k} className="px-5 py-4" style={{ background: PAPER }}>
                  <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>{s.k}</div>
                  <div className="text-xl font-bold" style={{ color: s.c }}>{s.v}</div>
                </div>
              ))}
            </div>
          </motion.header>

          <section className="mb-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
              <div>
                <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'The map, day by day' : 'El mapa, día por día'}</h2>
                <p className="text-sm" style={{ color: MUTED }}>{isEn ? 'Difference from the normal sea surface temperature. Move over the map to read a point.' : 'Diferencia frente a la temperatura normal de la superficie del mar. Pasa sobre el mapa para leer un punto.'}</p>
              </div>
            </div>
            <div className="mb-3 max-w-3xl mx-auto">
              <div className="h-3 rounded-full" style={{ background: gradient, border: `1px solid ${RULE}` }} />
              <div className="flex justify-between text-xs mt-1 tabular-nums" style={{ color: MUTED, fontFamily: MONO }}>
                <span>−{scale} °C</span><span>{isEn ? 'normal' : 'normal'}</span><span>+{scale} °C</span>
              </div>
              <div className="flex justify-between text-[11px] uppercase tracking-wide" style={{ color: MUTED }}>
                <span>{isEn ? 'colder than normal' : 'más frío que lo normal'}</span><span>{isEn ? 'warmer than normal' : 'más caliente que lo normal'}</span>
              </div>
            </div>
            <div className="max-w-3xl mx-auto relative" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
              <SeaMap data={data} frame={frame} scale={scale} isEn={isEn} fmt={fmt} />
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full text-sm font-bold tabular-nums pointer-events-none" style={{ background: 'rgba(255,252,247,.92)', border: `1px solid ${RULE}` }}>
                {day(frame.date, { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
            </div>
            <div className="flex items-center gap-3 mt-4 max-w-3xl mx-auto">
              <input type="range" min={0} max={data.frames.length - 1} value={idx} onChange={e => setIdx(Number(e.target.value))} onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)}
                className="flex-1" style={{ accentColor: TERRA }} aria-label={isEn ? 'Day' : 'Día'} />
            </div>
          </section>

          <section className="mb-10">
            <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'The last twelve months in the Niño 1+2 region' : 'Los últimos doce meses en la región Niño 1+2'}</h2>
            <p className="text-sm mb-4" style={{ color: MUTED }}>{isEn ? 'Daily average of the region, in degrees above or below normal.' : 'Promedio diario de la región, en grados por encima o por debajo de lo normal.'}</p>
            <div className="py-4" >
              <SeriesChart series={n.series} loc={loc} fmt={fmt} isEn={isEn} />
            </div>
          </section>

          <section className="mb-10">
            <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'The last year, week by week: sea and rain' : 'El último año, semana a semana: el mar y la lluvia'}</h2>
            <p className="text-sm mb-4" style={{ color: MUTED }}>{isEn ? 'The sea against normal for each week and, on Peru’s land, the rain of the previous 30 days against normal.' : 'El mar respecto a lo normal en cada semana y, sobre el Perú, la lluvia de los 30 días anteriores respecto a lo normal.'}</p>
            <div className="max-w-3xl"><SeaLoop en={isEn} /></div>
          </section>


          <section className="pt-8" style={{ borderTop: `1px solid ${RULE}` }}>
            <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{isEn ? 'What this map shows' : 'Qué muestra este mapa'}</h2>
            <p className="leading-relaxed max-w-2xl mb-3" style={{ color: '#4A4E5C' }}>
              {isEn
                ? 'The colour is the difference between the sea surface temperature of each day and the average for that date between 1971 and 2000. A coastal El Niño is a prolonged warming of the sea off northern Peru: the dashed box is the Niño 1+2 region that scientists use to follow it. This daily figure is not the official ICEN index, which uses monthly data, a three-month average and a different reference period.'
                : 'El color es la diferencia entre la temperatura de la superficie del mar de cada día y el promedio de esa fecha entre 1971 y 2000. Un Niño costero es un calentamiento prolongado del mar frente al norte del Perú: el recuadro punteado es la región Niño 1+2 que la ciencia usa para seguirlo. Esta cifra diaria no es el índice oficial ICEN, que usa datos mensuales, un promedio de tres meses y otro periodo de referencia.'}
            </p>
            <p className="leading-relaxed max-w-2xl mb-5" style={{ color: '#4A4E5C' }}>
              {isEn
                ? 'The data come from NOAA satellites and buoys (OISST), arrive one day late and are updated here every day. This page does not replace the official statements of the ENFEN commission, which is the body that declares El Niño alerts in Peru.'
                : 'Los datos vienen de satélites y boyas de la NOAA (OISST), llegan con un día de retraso y se actualizan aquí cada día. Esta página no reemplaza los comunicados oficiales de la comisión ENFEN, que es quien declara las alertas de El Niño en el Perú.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a href="/assets/data/sst_anomaly_map.json" download className="text-sm px-4 py-2 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
                {isEn ? 'Download the data' : 'Descargar los datos'}
              </a>
              <Link href="/estadisticas/lluvias" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Rainfall by department' : 'Lluvias por departamentos'}
              </Link>
              <Link href="/estadisticas/precios-diarios/mayoristas" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Wholesale food prices' : 'Precios mayoristas de alimentos'}
              </Link>
              <span className="text-xs px-3 py-1.5 rounded-full font-semibold" style={{ background: '#F3EEE6', color: INK, fontFamily: MONO }}>NOAA OISST</span>
            </div>
          </section>

        </div>
      </div>
    </MotionConfig>
  );
}
