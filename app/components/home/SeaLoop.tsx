'use client';

/* The sea off Peru as a short film: the last year of sea surface temperature against normal, week by week,
   running by itself in a loop. Peru's land shows the rain of the 30 days that end each week against normal
   (rain_anomaly_film.json, CHIRPS v3), brown drier and green wetter. It stops while the cursor is on the map.
   Rebuilt every day by the pipeline. */
import { useEffect, useMemo, useRef, useState } from 'react';

interface Frame { date: string; nino12?: number | null; values: (number | null)[] }
interface SstData {
  metadata: { last_date: string; generated_at: string };
  grid: { lat_north: number; lat_south: number; lon_west: number; lon_east: number; n_lat: number; n_lon: number; step: number };
  nino12_box: { lat: [number, number]; lon: [number, number] };
  color_scale_max?: number;
  frames: Frame[];
}
type Ring = number[][];
interface RainFrame { date: string; rain_end: string; piura_mm: number; values: (number | null)[] }
interface RainData {
  metadata: { final_through: string; preliminary_through: string };
  grid: { lat_north: number; lon_west: number; step: number; n_lat: number; n_lon: number };   // edges of the grid, not centres
  cells: number[]; color_scale_max: number; frames: RainFrame[];
}
// Rain: brown below normal, white at normal, green above. Drawn with 'multiply' over the relief, so white leaves the
// land as it is and the shading of the Andes shows through the colours.
const RAIN_STOPS: [number, [number, number, number]][] = [[-1, [150, 98, 45]], [-0.5, [222, 190, 140]], [0, [255, 255, 255]], [0.5, [156, 199, 154]], [1, [46, 125, 79]]];
function rainColor(t: number): [number, number, number] {
  const x = Math.max(-1, Math.min(1, t));
  for (let i = 1; i < RAIN_STOPS.length; i++) {
    if (x <= RAIN_STOPS[i][0]) {
      const [a, ca] = RAIN_STOPS[i - 1], [b, cb] = RAIN_STOPS[i];
      const f = (x - a) / (b - a);
      return [0, 1, 2].map(k => Math.round(ca[k] + f * (cb[k] - ca[k]))) as [number, number, number];
    }
  }
  return RAIN_STOPS[RAIN_STOPS.length - 1][1];
}
const INK = '#2D3142', TERRA = '#C65D3E', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FFFCF7', LAND = '#F1ECE3';
const CITIES = [
  { name: 'Lima', lat: -12.05, lon: -77.04 }, { name: 'Piura', lat: -5.19, lon: -80.63 },
  { name: 'Trujillo', lat: -8.11, lon: -79.03 }, { name: 'Arequipa', lat: -16.4, lon: -71.54 },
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
function SeaMap({ data, frame, scale, isEn, fmt, rain, rainFrame }: { data: SstData; frame: Frame; scale: number; isEn: boolean; fmt: (v: number) => string; rain?: RainData | null; rainFrame?: RainFrame | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rainCanvas = useRef<HTMLCanvasElement>(null);
  const [rings, setRings] = useState<Ring[]>([]);
  const [hover, setHover] = useState<{ x: number; y: number; lat: number; lon: number; v: number | null; mm: number | null } | null>(null);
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
    const rc = rainCanvas.current, rctx2 = rc?.getContext('2d');
    if (rctx2 && rc) rctx2.clearRect(0, 0, rc.width, rc.height);
    if (rain && rainFrame && rctx2) {
      rctx2.imageSmoothingEnabled = true; rctx2.imageSmoothingQuality = 'high';
      const rg = rain.grid, roff = document.createElement('canvas'); roff.width = rg.n_lon; roff.height = rg.n_lat;
      const rctx = roff.getContext('2d')!; const rimg = rctx.createImageData(rg.n_lon, rg.n_lat);
      rain.cells.forEach((cell, j) => {
        const v = rainFrame.values[j]; if (v == null) return;
        const [r, gg, b] = rainColor(v / rain.color_scale_max);
        rimg.data[cell * 4] = r; rimg.data[cell * 4 + 1] = gg; rimg.data[cell * 4 + 2] = b; rimg.data[cell * 4 + 3] = 255;
      });
      rctx.putImageData(rimg, 0, 0);
      const x0 = px(rg.lon_west), x1 = px(rg.lon_west + rg.n_lon * rg.step), y0 = py(rg.lat_north), y1 = py(rg.lat_north - rg.n_lat * rg.step);
      rctx2.drawImage(roff, x0, y0, x1 - x0, y1 - y0);
    }
  }, [frame, scale, g.n_lat, g.n_lon, rain, rainFrame]); // eslint-disable-line react-hooks/exhaustive-deps

  const path = useMemo(() => rings.map(r => r.map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join('') + 'Z').join(''), [rings]); // eslint-disable-line react-hooks/exhaustive-deps
  const box = data.nino12_box;
  const pick = (cx: number, cy: number, el: HTMLDivElement) => {
    const b = el.getBoundingClientRect();
    const fx = (cx - b.left) / b.width, fy = (cy - b.top) / b.height;
    const col = Math.max(0, Math.min(g.n_lon - 1, Math.floor(fx * g.n_lon))), row = Math.max(0, Math.min(g.n_lat - 1, Math.floor(fy * g.n_lat)));
    const lat = g.lat_north - row * g.step, lon = g.lon_west + col * g.step;
    let mm: number | null = null;
    if (rain && rainFrame) {
      const latP = (g.lat_north + g.step / 2) - fy * g.n_lat * g.step, lonP = (g.lon_west - g.step / 2) + fx * g.n_lon * g.step;
      const rr = Math.floor((rain.grid.lat_north - latP) / rain.grid.step), rc = Math.floor((lonP - rain.grid.lon_west) / rain.grid.step);
      const j = rr >= 0 && rc >= 0 && rr < rain.grid.n_lat && rc < rain.grid.n_lon ? rain.cells.indexOf(rr * rain.grid.n_lon + rc) : -1;
      mm = j >= 0 ? rainFrame.values[j] : null;
    }
    setHover({ x: fx * 100, y: fy * 100, lat, lon, v: frame.values[row * g.n_lon + col], mm });
  };
  return (
    <div className="relative rounded-2xl overflow-hidden touch-pan-y" style={{ border: `1px solid ${RULE}`, aspectRatio: `${W} / ${H}`, background: LAND }}
      onMouseMove={e => pick(e.clientX, e.clientY, e.currentTarget)} onMouseLeave={() => setHover(null)}
      onTouchStart={e => pick(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget)}>
      <canvas ref={canvas} width={W} height={H} className="absolute inset-0 w-full h-full" />
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full pointer-events-none">
        <image href="/assets/geo/relief_peru.png" x={px(RELIEF.lon_west)} y={py(RELIEF.lat_north)} width={px(RELIEF.lon_east) - px(RELIEF.lon_west)} height={py(RELIEF.lat_south) - py(RELIEF.lat_north)} preserveAspectRatio="none" />
      </svg>
      <canvas ref={rainCanvas} width={W} height={H} className="absolute inset-0 w-full h-full pointer-events-none" style={{ mixBlendMode: 'multiply' }} />
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full pointer-events-none">
        <path d={path} fill="none" stroke="#8F8676" strokeWidth="0.7" />
        <text x={W - 10} y={H - 12} fontSize="14" fontWeight="700" fill="#C65D3E" textAnchor="end" stroke="#FFFCF7" strokeWidth="3" paintOrder="stroke">qhawarina.pe</text>
        <rect x={px(box.lon[0])} y={py(box.lat[1])} width={px(box.lon[1]) - px(box.lon[0])} height={py(box.lat[0]) - py(box.lat[1])}
          fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="5 4" />
        <text x={px(box.lon[0]) + 6} y={py(box.lat[1]) + 15} fontSize="12" fontWeight="700" fill={INK}>{isEn ? 'Niño 1+2 region' : 'Región Niño 1+2'}</text>
        {CITIES.map(c => (
          <g key={c.name}>
            <circle cx={px(c.lon)} cy={py(c.lat)} r="3" fill={INK} stroke={PAPER} strokeWidth="1.2" />
            <text x={px(c.lon) + 6} y={py(c.lat) + 4} fontSize="11" fill={INK} fontWeight="600">{c.name}</text>
          </g>
        ))}
      </svg>
      {hover && (
        <>
          <div className="absolute w-3 h-3 rounded-full pointer-events-none" style={{ left: `${hover.x}%`, top: `${hover.y}%`, transform: 'translate(-50%,-50%)', border: `2px solid ${INK}`, background: 'rgba(255,255,255,.5)' }} />
          <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
            style={{ left: `${hover.x}%`, top: `${hover.y}%`, transform: `translate(${hover.x > 60 ? '-108%' : '14px'}, ${hover.y > 70 ? '-110%' : '10px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
            <div style={{ color: MUTED }}>{Math.abs(hover.lat).toFixed(1)}°{hover.lat <= 0 ? 'S' : 'N'}, {Math.abs(hover.lon).toFixed(1)}°O</div>
            {hover.v != null
              ? <div className="text-base font-bold" style={{ color: hover.v >= 0 ? TERRA : '#2166AC' }}>{fmt(hover.v)} °C</div>
              : hover.mm != null
                ? <div><div className="text-base font-bold" style={{ color: hover.mm >= 0 ? '#2E7D4F' : '#8A5A2B' }}>{hover.mm > 0 ? '+' : hover.mm < 0 ? '−' : ''}{Math.abs(hover.mm)} mm</div><div style={{ color: MUTED }}>{isEn ? 'rain in 30 days vs normal' : 'lluvia en 30 días vs lo normal'}</div></div>
                : <div className="font-semibold">{isEn ? 'Land' : 'Tierra'}</div>}
          </div>
        </>
      )}
    </div>
  );
}

export default function SeaLoop({ en }: { en: boolean }) {
  const [data, setData] = useState<SstData | null>(null);
  const [idx, setIdx] = useState(0);
  const [held, setHeld] = useState(false);
  const [rain, setRain] = useState<RainData | null>(null);
  useEffect(() => {
    fetch(`/assets/data/sst_anomaly_film.json?v=${new Date().toISOString().slice(0, 10)}`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: SstData) => {
        const n = d.grid.n_lat * d.grid.n_lon;
        const frames = (d.frames ?? []).filter(f => f.values.length === n);      // a frame of the wrong size is dropped, not drawn
        if (!frames.length) return;
        setData({ ...d, frames });
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setStill(true); setIdx(frames.length - 1); }
      }).catch(() => {});
    // rain is an extra layer: without it the film shows the sea alone
    fetch(`/assets/data/rain_anomaly_film.json?v=${new Date().toISOString().slice(0, 10)}`).then(r => r.ok ? r.json() : null)
      .then((d: RainData | null) => { if (d && d.frames?.length && d.cells?.length) setRain(d); }).catch(() => {});
  }, []);
  // The film runs only while it is on screen and the tab is in front.
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(es => setSeen(es[0].isIntersecting), { threshold: 0.25 });
    io.observe(box.current);
    const vis = () => setSeen(s => s && !document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [data]);
  useEffect(() => {
    if (held || still || !seen || !data) return;
    const last = data.frames.length - 1;
    const t = setTimeout(() => setIdx(i => (i >= last ? 0 : i + 1)), idx >= last ? 4000 : 190);
    return () => clearTimeout(t);
  }, [held, still, seen, data, idx]);
  if (!data) return <div className="rounded-2xl" style={{ aspectRatio: '101 / 89', background: LAND, border: `1px solid ${RULE}` }} />;
  const frame = data.frames[idx], scale = data.color_scale_max ?? 8;
  const rainFrame = rain?.frames.find(f => f.date === frame.date) ?? null;
  const short = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(en ? 'en-US' : 'es-PE', { day: 'numeric', month: 'short' });
  const fmt = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${en ? Math.abs(v).toFixed(1) : Math.abs(v).toFixed(1).replace('.', ',')}`;
  const date = new Date(`${frame.date}T12:00:00`).toLocaleDateString(en ? 'en-US' : 'es-PE', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div>
      <div ref={box} className="relative" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onClick={() => setStill(v => !v)}
        role="button" tabIndex={0} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setStill(v => !v); } }}
        aria-label={en ? 'Film of the sea temperature. Press to stop or resume' : 'Película de la temperatura del mar. Pulsa para detener o reanudar'}>
        <SeaMap data={data as any} frame={frame} scale={scale} isEn={en} fmt={fmt} rain={rain} rainFrame={rainFrame} />
        <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full text-sm font-bold tabular-nums pointer-events-none" style={{ background: 'rgba(255,252,247,.92)', border: `1px solid ${RULE}` }}>{date}{frame.nino12 != null && <span style={{ color: TERRA }}> · {fmt(frame.nino12)} °C</span>}{rainFrame && <span style={{ color: rainFrame.piura_mm >= 0 ? '#2E7D4F' : '#8A5A2B' }}> · Piura {rainFrame.piura_mm > 0 ? '+' : rainFrame.piura_mm < 0 ? '−' : ''}{Math.abs(Math.round(rainFrame.piura_mm))} mm</span>}</div>
        <div className="absolute left-0 bottom-0 h-1 rounded-r" style={{ width: `${((idx + 1) / data.frames.length) * 100}%`, background: INK, transition: 'width .19s linear' }} />
      </div>
      <p className="text-[12px] mt-1.5" style={{ color: MUTED }}>{still ? (en ? 'Stopped. Click the map to resume.' : 'Detenida. Haz clic en el mapa para reanudar.') : (en ? 'Click the map to stop it.' : 'Haz clic en el mapa para detenerla.')}</p>
      <div className="flex items-center gap-2 mt-2 text-[12px]" style={{ color: MUTED }}>
        <span>{en ? `colder (−${scale} °C)` : `más frío (−${scale} °C)`}</span>
        <span className="h-2.5 flex-1 rounded-sm" style={{ background: 'linear-gradient(90deg, rgb(33,102,172) 0%, rgb(146,197,222) 25%, rgb(250,246,238) 50%, rgb(253,219,180) 62.5%, rgb(244,165,110) 75%, rgb(205,84,56) 87.5%, rgb(122,20,28) 100%)' }} />
        <span>{en ? `warmer (+${scale} °C)` : `más caliente (+${scale} °C)`}</span>
      </div>
      {rain && rainFrame && (
        <>
          <div className="flex items-center gap-2 mt-1.5 text-[12px]" style={{ color: MUTED }}>
            <span>{en ? `drier (−${rain.color_scale_max} mm)` : `más seco (−${rain.color_scale_max} mm)`}</span>
            <span className="h-2.5 flex-1 rounded-sm" style={{ background: 'linear-gradient(90deg, rgb(150,98,45) 0%, rgb(222,190,140) 25%, rgb(241,236,227) 50%, rgb(156,199,154) 75%, rgb(46,125,79) 100%)' }} />
            <span>{en ? `wetter (+${rain.color_scale_max} mm)` : `más lluvioso (+${rain.color_scale_max} mm)`}</span>
          </div>
          <p className="text-[12px] mt-1.5" style={{ color: MUTED }}>
            {en
              ? `On land, rain of the 30 days up to ${short(rainFrame.rain_end)} against normal (CHIRPS v3; after ${short(rain.metadata.final_through)} preliminary). Sea: NOAA OISST.`
              : `En tierra, la lluvia de los 30 días al ${short(rainFrame.rain_end)} respecto a lo normal (CHIRPS v3; después del ${short(rain.metadata.final_through)}, dato preliminar). Mar: NOAA OISST.`}
          </p>
        </>
      )}
    </div>
  );
}
