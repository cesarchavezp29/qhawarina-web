'use client';

/* The satellite's own picture of Peru at night, one per year since 2012 (about 450 m per pixel). The reader runs the
   years, moves to a city or drags the picture, and chooses between all the light and the light added since 2012.
   Images and figures: scripts/build_ntl_web_images.py in the data repository (NASA Black Marble, VNP46A3). The long
   timeline, 1992 to 2024, comes from the older satellites at half the detail (build_ntl_web_history.py): pictures only,
   no figures, because that series jumps when the satellite changes (1995, 2012) and overstates growth after 2014.
   Two sizes are served: full for computers, half for phones. Only the year on screen and its neighbours are loaded. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { num } from '../../lib/fmt';

export interface ViewerMeta {
  years: string[]; last_month: string; box: { west: number; north: number; east: number; south: number }; size: [number, number]; threshold_nw: number;
  places: { key: string; name: string; lon: number; lat: number; width: number | null; km2: number[] }[];
  departments: Record<string, number[]>; bounds: Record<string, [number, number, number, number]>;
}
export interface Shape { name: string; ring: [number, number][][] }
const GOLD = '#F5B041', BLUE = '#46C8FF', NIGHT = '#000000';
const CITIES: [string, number, number, number][] = [   // name, lon, lat, widest view (degrees) that shows it
  ['Lima', -77.04, -12.05, 99], ['Arequipa', -71.54, -16.40, 99], ['Trujillo', -79.03, -8.11, 99], ['Piura', -80.63, -5.19, 99], ['Cusco', -71.97, -13.53, 99], ['Iquitos', -73.25, -3.75, 99],
  ['Pucallpa', -74.55, -8.38, 99], ['Chiclayo', -79.84, -6.77, 6], ['Sullana', -80.69, -4.90, 4], ['Paita', -81.11, -5.09, 4], ['Ica', -75.73, -14.07, 6], ['Chincha', -76.13, -13.41, 4], ['Pisco', -76.20, -13.71, 4],
  ['Juliaca', -70.13, -15.49, 6], ['Puno', -70.02, -15.84, 4], ['Puerto Maldonado', -69.19, -12.59, 8], ['Huancayo', -75.21, -12.07, 6], ['Tacna', -70.25, -18.01, 6], ['Chimbote', -78.58, -9.08, 6], ['Cajamarca', -78.51, -7.16, 6],
  ['Ayacucho', -74.22, -13.16, 6], ['Huánuco', -76.24, -9.93, 6], ['Tarapoto', -76.37, -6.49, 6], ['Tumbes', -80.45, -3.57, 6], ['Ancón', -77.17, -11.77, 2], ['Chosica', -76.69, -11.94, 2], ['Lurín', -76.87, -12.28, 2], ['Urubamba', -72.12, -13.31, 2]];

export default function LightViewer({ meta, history, shapes, en, focus, look: fixedLook, height = 620, tools = true, yearIndex }:
  { meta: ViewerMeta; history?: string[]; shapes: Shape[]; en: boolean; focus?: string | null; look?: 'luz' | 'nueva'; height?: number; tools?: boolean; yearIndex?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [phone, setPhone] = useState(false);
  const [place, setPlace] = useState('peru');
  const [view, setView] = useState({ lon: -75, lat: -9.2, w: 0 });            // w = 0: the whole country, fitted to the frame
  const [look, setLook] = useState<'luz' | 'nueva'>(fixedLook ?? 'luz');
  const [era, setEra] = useState<'sat' | 'long'>('sat');
  const years = era === 'long' && history ? history : meta.years, end = years.length - 1;
  const [i, setI] = useState(meta.years.length - 1);
  const [play, setPlay] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number; lon: number; lat: number } | null>(null);
  const yi = yearIndex ?? i, B = meta.box, spanLon = B.east - B.west, spanLat = B.north - B.south;

  useEffect(() => {
    const el = box.current; if (!el) return;
    const o = new ResizeObserver(([e]) => { setSize([e.contentRect.width, e.contentRect.height]); setPhone(e.contentRect.width < 560); });
    o.observe(el); return () => o.disconnect();
  }, []);
  useEffect(() => {                                                             // a department chosen outside: go to it
    if (focus === undefined) return;
    const b = focus ? meta.bounds[focus] : null;
    if (!b) { setView({ lon: -75, lat: -9.2, w: 0 }); return; }
    const ratio = size[0] && size[1] ? size[0] / size[1] : 0.7;
    setView({ lon: (b[0] + b[2]) / 2, lat: (b[1] + b[3]) / 2, w: Math.max(b[2] - b[0], (b[3] - b[1]) * ratio) * 1.15 });
  }, [focus, meta, size]);
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => setI(v => { if (v >= end) { setPlay(false); return v; } return v + 1; }), era === 'long' ? 600 : 850);
    return () => clearTimeout(t);
  }, [play, i, end, era]);

  const [W, H] = size, fit = W && H ? Math.min(W / spanLon, H / spanLat) : 1;
  const k = view.w ? Math.max(fit, W / view.w) : fit;                           // pixels per degree
  const left = W / 2 - (view.lon - B.west) * k, top = H / 2 - (B.north - view.lat) * k;
  const wide = W / k;
  const layer = { width: spanLon * k, height: spanLat * k, transform: `translate3d(${left}px, ${top}px, 0)`, transition: drag ? 'none' : 'transform .9s ease, width .9s ease, height .9s ease' };
  const want = useMemo(() => Array.from(new Set([yi, Math.max(0, yi - 1), Math.min(end, yi + 1)])), [yi, end]);
  const src = (y: string, l: string) => era === 'long' ? `/assets/ntl/h_${l}_${y}.webp` : `/assets/ntl/${l}_${y}${phone ? '_m' : ''}.webp?v=${meta.last_month}`;
  const turn = (e: 'sat' | 'long') => { setPlay(false); setEra(e); setI((e === 'long' && history ? history : meta.years).length - 1); };
  const go = (key: string) => { const p = meta.places.find(q => q.key === key); if (!p) return; setPlace(key); setView({ lon: p.lon, lat: p.lat, w: p.width ?? 0 }); };
  const zoom = (f: number) => setView(v => { const now = W / k, w = Math.min(spanLon, Math.max(0.35, now * f)); return { lon: v.lon, lat: v.lat, w: w >= W / fit * 0.98 ? 0 : w }; });
  const path = (s: Shape) => s.ring.map(r => `M${r.map(([a, b]) => `${((a - B.west) / spanLon * 1000).toFixed(1)},${((B.north - b) / spanLat * 1000).toFixed(1)}`).join('L')}Z`).join('');
  const paths = useMemo(() => shapes.map(s => ({ name: s.name, d: path(s) })), [shapes]);          // eslint-disable-line react-hooks/exhaustive-deps
  const yearName = (j: number) => years[j] === 'ultimo' ? (en ? 'last 12 months' : 'últimos 12 meses') : years[j];
  const p = meta.places.find(q => q.key === place)!, n = (v: number) => num(en, v, 0);
  const pct = era === 'sat' ? 100 * (p.km2[yi] / p.km2[0] - 1) : 0;
  const pill = (on: boolean) => ({ background: on ? GOLD : 'rgba(255,255,255,.07)', color: on ? '#1B1305' : '#E9E4DA', border: `1px solid ${on ? GOLD : 'rgba(255,255,255,.18)'}`, fontWeight: on ? 700 : 500 });

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: NIGHT, color: '#F2EEE6' }}>
      {tools && <div className="px-4 sm:px-6 pt-5 pb-4">
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={en ? 'Places' : 'Lugares'}>
          {meta.places.map(q => <button key={q.key} onClick={() => go(q.key)} aria-pressed={place === q.key} className="text-[14px] px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0" style={pill(place === q.key)}>{q.name}</button>)}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 mt-4">
          <div>
            <p style={{ fontFamily: 'var(--font-serif, Georgia, serif)', fontSize: 'clamp(1.7rem, 4vw, 2.4rem)', lineHeight: 1.1 }}>{p.name}, <span style={{ color: GOLD }}>{yearName(yi)}</span></p>
            <p className="text-[16px] mt-1" style={{ color: '#CFC9BD' }}>
              {era === 'long' ? (en ? 'Older satellites, with half the detail. They show how the country lit up, not by how much.' : 'Satélites más antiguos, con la mitad del detalle. Muestran cómo se encendió el país, no cuánto.')
                : yi === 0 ? (en ? <>{n(p.km2[0])} km² lit at night</> : <>{n(p.km2[0])} km² iluminados de noche</>)
                : (en ? <>{n(p.km2[yi])} km² lit at night, <b style={{ color: BLUE }}>{pct >= 0 ? '+' : '−'}{n(Math.abs(pct))}%</b> against 2012</> : <>{n(p.km2[yi])} km² iluminados de noche, <b style={{ color: BLUE }}>{pct >= 0 ? '+' : '−'}{n(Math.abs(pct))}%</b> frente a 2012</>)}
            </p>
          </div>
          <div className="flex gap-2" role="group" aria-label={en ? 'What to show' : 'Qué mostrar'}>
            <button onClick={() => setLook('luz')} aria-pressed={look === 'luz'} className="text-[14px] px-3.5 py-1.5 rounded-full" style={pill(look === 'luz')}>{en ? 'All the light' : 'Toda la luz'}</button>
            <button onClick={() => setLook('nueva')} aria-pressed={look === 'nueva'} className="text-[14px] px-3.5 py-1.5 rounded-full" style={pill(look === 'nueva')}>{en ? `What is new since ${years[0]}` : `Lo nuevo desde ${years[0]}`}</button>
          </div>
        </div>
      </div>}
      <div ref={box} className="relative overflow-hidden select-none" style={{ height: phone && tools ? 'min(520px, 62vh)' : `min(${height}px, 78vh)`, cursor: drag ? 'grabbing' : 'grab', touchAction: view.w ? 'none' : 'pan-y', background: NIGHT }}
        onPointerDown={e => { if ((e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag({ x: e.clientX, y: e.clientY, lon: view.lon, lat: view.lat }); }}
        onPointerMove={e => { if (!drag || !view.w) return; setView(v => ({ ...v, lon: Math.min(B.east, Math.max(B.west, drag.lon - (e.clientX - drag.x) / k)), lat: Math.min(B.north, Math.max(B.south, drag.lat + (e.clientY - drag.y) / k)) })); }}
        onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        <div className="absolute top-0 left-0" style={layer}>
          {W > 0 && want.map(j => (['luz', 'nueva'] as const).filter(l => l === look || j === yi).map(l => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`${era}-${l}-${years[j]}`} src={src(years[j], l)} alt={j === yi && l === look ? (en ? `Night lights, ${yearName(j)}` : `Luces nocturnas, ${yearName(j)}`) : ''} draggable={false} className="absolute inset-0 w-full h-full"
              style={{ opacity: j === yi && l === look ? 1 : 0, transition: 'opacity .55s linear, filter .9s ease', filter: k < 110 ? 'contrast(1.2) brightness(2.1) saturate(1.1)' : k < 260 ? 'contrast(1.1) brightness(1.35)' : 'none', mixBlendMode: 'lighten' }} />)))}
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
            {paths.map(s => <path key={s.name} d={s.d} fill="none" stroke={focus === s.name ? '#FFFFFF' : '#5B6274'} strokeOpacity={focus === s.name ? 0.95 : 0.5} strokeWidth={focus === s.name ? 2 : 1} vectorEffect="non-scaling-stroke" />)}
          </svg>
        </div>
        {W > 0 && CITIES.filter(c => c[3] >= wide && !(phone && wide > 10 && ['Trujillo', 'Pucallpa'].includes(c[0]))).map(([nm, lo, la]) => {
          const x = left + (lo - B.west) * k, y = top + (B.north - la) * k;
          if (x < -40 || y < 0 || x > W + 10 || y > H) return null;
          return <span key={nm} className="absolute text-[13px] pointer-events-none whitespace-nowrap" style={{ left: 0, top: 0, transform: `translate3d(${x + 9}px, ${y - 20}px, 0)`, transition: drag ? 'none' : 'transform .9s ease', color: '#E9E4DA', textShadow: '0 0 4px #000, 0 0 4px #000, 0 0 2px #000' }}>{nm}</span>;
        })}
        {tools && <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          {[[0.6, '+', en ? 'Closer' : 'Acercar'], [1.7, '−', en ? 'Further' : 'Alejar']].map(([f, t, l]) => <button key={t as string} onClick={() => zoom(f as number)} aria-label={l as string} className="w-10 h-10 rounded-full text-[20px] leading-none" style={{ background: 'rgba(5,7,12,.75)', border: '1px solid rgba(255,255,255,.35)', color: 'white' }}>{t as string}</button>)}
        </div>}
        <span className="absolute left-4 bottom-3 text-[13px] font-bold pointer-events-none" style={{ color: GOLD, textShadow: '0 0 4px #000' }}>qhawarina.pe</span>
      </div>
      {tools && <div className="px-4 sm:px-6 py-4">
        {history && <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label={en ? 'Timeline' : 'Línea de tiempo'}>
          <button onClick={() => turn('sat')} aria-pressed={era === 'sat'} className="text-[14px] px-3.5 py-1.5 rounded-full" style={pill(era === 'sat')}>{en ? '2012 to today, full detail' : '2012 a hoy, en detalle'}</button>
          <button onClick={() => turn('long')} aria-pressed={era === 'long'} className="text-[14px] px-3.5 py-1.5 rounded-full" style={pill(era === 'long')}>{en ? `Since ${history[0]}` : `Desde ${history[0]}`}</button>
        </div>}
        <div className="flex items-center gap-4">
          <button onClick={() => { if (!play && i >= end) setI(0); setPlay(v => !v); }} className="shrink-0 text-[15px] px-5 py-2 rounded-full font-semibold" style={{ background: GOLD, color: '#1B1305' }}>{play ? (en ? 'Pause' : 'Pausar') : (en ? 'Play the years' : 'Ver los años')}</button>
          <input type="range" min={0} max={end} value={i} onChange={e => { setPlay(false); setI(Number(e.target.value)); }} aria-label={en ? 'Year' : 'Año'} className="w-full" style={{ accentColor: GOLD, height: 28 }} />
        </div>
        <div className="flex justify-between text-[13px] mt-1 pl-0 sm:pl-[150px]" style={{ color: '#AFA99D' }}><span>{years[0]}</span><span>{yearName(end)}</span></div>
        {look === 'nueva' && <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-[14px]" style={{ color: '#CFC9BD' }}>
          <span className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-full" style={{ background: GOLD }} />{en ? `light already there in ${years[0]}` : `luz que ya había en ${years[0]}`}</span>
          <span className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-full" style={{ background: BLUE }} />{en ? 'light added since then' : 'luz que apareció después'}</span></div>}
      </div>}
    </div>
  );
}
