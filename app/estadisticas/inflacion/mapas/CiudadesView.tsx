'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

type Key = 'twelve_months' | 'monthly';
interface City { name: string; department: string; capital: boolean; monthly: Record<string, number>; twelve_months: Record<string, number> }
interface Data { months: string[]; national: Record<Key, Record<string, number>>; cities: City[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* One hue, darker is more inflation. Cuts are fixed for each measure so that the film can be read. */
const CUTS: Record<Key, number[]> = { twelve_months: [2, 4, 6, 8], monthly: [0, 0.3, 0.6, 1] };
const SHADES = ['#F6E7DD', '#EBC3AD', '#DC9475', '#C65D3E', '#8A3520'];
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W, py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const STEP = 800, REST = 3500;
/* where each city is: latitude, longitude. The figure belongs to the city, not to its whole department. */
const WHERE: Record<string, [number, number]> = {
  Abancay: [-13.634, -72.881], Arequipa: [-16.399, -71.535], Ayacucho: [-13.159, -74.224], Cajamarca: [-7.164, -78.5], 'Cerro de Pasco': [-10.668, -76.257],
  Chachapoyas: [-6.232, -77.869], Chiclayo: [-6.771, -79.841], Chimbote: [-9.075, -78.594], Cusco: [-13.532, -71.968], Huancavelica: [-12.786, -74.976],
  Huancayo: [-12.065, -75.205], 'Huánuco': [-9.931, -76.242], Huaraz: [-9.528, -77.528], Ica: [-14.068, -75.729], Iquitos: [-3.744, -73.252],
  'Lima Metropolitana': [-12.046, -77.043], Moquegua: [-17.194, -70.935], Moyobamba: [-6.034, -76.972], Piura: [-5.195, -80.633], Pucallpa: [-8.379, -74.554],
  'Puerto Maldonado': [-12.593, -69.189], Puno: [-15.84, -70.022], Tacna: [-18.015, -70.254], Tarapoto: [-6.483, -76.365], Trujillo: [-8.112, -79.029], Tumbes: [-3.567, -80.452],
};

export default function CiudadesView({ data, en }: { data: Data; en: boolean }) {
  /* the months that follow one another without a gap, ending in the latest one */
  const months = useMemo(() => {
    const all = data.months, out = [all[all.length - 1]];
    for (let k = all.length - 2; k >= 0; k--) {
      const [y, m] = out[0].split('-').map(Number);
      const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
      if (all[k] !== prev) break;
      out.unshift(all[k]);
    }
    return out;
  }, [data]);
  const lastM = months[months.length - 1];
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [key, setKey] = useState<Key>('twelve_months');
  const [i, setI] = useState(months.length - 1);
  const [held, setHeld] = useState(true);   /* opens on the latest official month; the animation runs on request */
  const [picked, setPicked] = useState('Lima Metropolitana');
  const [hover, setHover] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(false);

  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => setShapes(fc.features.map((ft: any) => {
      const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
      return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
    }))).catch(() => setShapes([]));
  }, []);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let wait = 0;
    const t = setInterval(() => {
      if (!seen.current) return;
      setI(v => {
        if (v < months.length - 1) return v + 1;
        if (wait < REST / STEP) { wait += 1; return v; }
        wait = 0;
        return 0;
      });
    }, STEP);
    return () => clearInterval(t);
  }, [held, months.length]);

  const m = months[i];
  const shade = (v: number) => SHADES[CUTS[key].filter(c => v >= c).length];
  const n = (v: number) => num(en, v, key === 'monthly' ? 2 : 1);
  const label = (ym: string) => `${(en ? MON : MES)[Number(ym.slice(5)) - 1]}${en ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const order = useMemo(() => [...data.cities].sort((a, b) => b.twelve_months[lastM] - a.twelve_months[lastM]), [data, lastM]);
  const top = order[0], low = order[order.length - 1];
  /* the map shows the capital of each department; Callao takes the figure of Metropolitan Lima, which includes it */
  const byDept = useMemo(() => {
    const o: Record<string, City> = {};
    data.cities.filter(c => c.capital).forEach(c => { o[c.department] = c; });
    if (o.LIMA) o.CALLAO = o.LIMA;
    return o;
  }, [data]);
  const cur = data.cities.find(c => c.name === picked)!;
  const shownCity = hover ? (data.cities.find(c => c.name === hover) ?? cur) : cur;
  const max = Math.max(...data.cities.flatMap(c => months.map(mm => Math.abs(c[key][mm] ?? 0))), 0.1);
  const line = useMemo(() => months.filter(mm => cur[key][mm] != null).map(mm => ({ d: mm, v: cur[key][mm] })), [cur, months, key]);
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const cuts = CUTS[key];

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href="/estadisticas/inflacion" className="hover:underline">{en ? 'Inflation' : 'Inflación'}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Prices and inflation' : 'Precios e inflación'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Inflation by city' : 'Inflación por ciudades'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? "Official INEI inflation in Peru's cities." : 'Inflación oficial del INEI en las ciudades del Perú.'}{' '}
          <span style={{ color: SOFT }}>{en ? `Highest in the year: ${top.name}, ${num(en, top.twelve_months[lastM], 2)}%. Lowest: ${low.name}, ${num(en, low.twelve_months[lastM], 2)}%. ${label(lastM)}.` : `Mayor alza en el año: ${top.name}, ${num(en, top.twelve_months[lastM], 2)}%. Menor: ${low.name}, ${num(en, low.twelve_months[lastM], 2)}%. ${label(lastM).replace(/^./, c => c.toUpperCase())}.`}</span>
        </p>

        <section className="mb-12" ref={box}>
          <div className="flex flex-wrap gap-2 mb-4" role="group">
            <button onClick={() => setKey('twelve_months')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(key === 'twelve_months')}>{en ? 'In the last 12 months' : 'En los últimos 12 meses'}</button>
            <button onClick={() => setKey('monthly')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(key === 'monthly')}>{en ? 'In the month' : 'En el mes'}</button>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-3">
            <div>
              <p style={{ fontFamily: SERIF, fontSize: '2.6rem', lineHeight: 1 }}>{label(m).replace(/^./, c => c.toUpperCase())}</p>
              <p className="text-[16px] mt-1">{en ? 'Peru' : 'Perú'}: <b>{n(data.national[key][m])}%</b></p>
            </div>
            <div className="flex-1 min-w-[260px] max-w-[520px]">
              <input type="range" min={0} max={months.length - 1} value={i} aria-label={en ? 'Month' : 'Mes'} className="w-full" style={{ accentColor: TERRA }}
                onChange={e => { setHeld(true); setI(Number(e.target.value)); }} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}>
                <span>{label(months[0])}</span>
                {held ? <button onClick={() => setHeld(false)} className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Play the months' : 'Ver mes a mes'}</button>
                  : <span>{en ? 'Move to stop on a month' : 'Mueve para elegir un mes'}</span>}
                <span>{label(lastM)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,420px),1fr] gap-10">
            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
                <span className="text-[14px]" style={{ color: SOFT }}>{shownCity && <><b style={{ color: INK }}>{shownCity.name}</b> · {n(shownCity[key][m])}%</>}</span>
              </div>
              <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? `Map of inflation by city, ${label(m)}` : `Mapa de la inflación por ciudad, ${label(m)}`} onMouseLeave={() => setHover(null)}>
                {shapes.map(s => <path key={s.name} d={s.d} fill="#EFECE6" stroke="#FAF8F4" strokeWidth="1" />)}
                {/* drawn from the lowest to the highest so that the darkest circles end on top; the chosen one last */}
                {[...data.cities].filter(c => WHERE[c.name] && c[key][m] != null).sort((a, b) => (a.name === picked ? 1 : b.name === picked ? -1 : a[key][m] - b[key][m])).map(c => {
                  const on = c.name === picked || c.name === hover;
                  return <circle key={c.name} cx={px(WHERE[c.name][1])} cy={py(WHERE[c.name][0])} r={on ? 13 : 10} fill={shade(c[key][m])} stroke={on ? INK : '#FAF8F4'} strokeWidth={on ? 2.5 : 1.5}
                    style={{ cursor: 'pointer', transition: 'fill 400ms' }} onMouseEnter={() => setHover(c.name)} onClick={() => setPicked(c.name)}>
                    <title>{c.name}</title>
                  </circle>;
                })}
              </svg>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[13px]" style={{ color: SOFT }}>
                {SHADES.map((c, k) => (
                  <span key={c} className="flex items-center gap-1.5">
                    <span className="inline-block w-4 h-4 rounded-sm" style={{ background: c, border: `1px solid ${RULE}` }} />
                    {k === 0 ? (en ? `under ${num(en, cuts[0], 2)}%` : `menos de ${num(en, cuts[0], 2)}%`) : k === SHADES.length - 1 ? (en ? `${num(en, cuts[k - 1], 2)}% or more` : `${num(en, cuts[k - 1], 2)}% o más`) : `${num(en, cuts[k - 1], 1)} ${en ? 'to' : 'a'} ${num(en, cuts[k], 2)}%`}
                  </span>
                ))}
              </div>
              <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Each circle is a city. The figure is for the city, not for its whole department.' : 'Cada círculo es una ciudad. La cifra es de la ciudad, no de todo su departamento.'}</p>
            </div>

            <div>
              <h2 className="text-[16px] font-bold mb-2">{key === 'monthly' ? (en ? `How much prices changed in ${label(m)}` : `Cuánto cambiaron los precios en ${label(m)}`) : (en ? `Price rise in the twelve months to ${label(m)}` : `Alza de precios en los doce meses hasta ${label(m)}`)}</h2>
              {order.map(c => {
                const v = c[key][m];
                return (
                  <button key={c.name} onClick={() => setPicked(c.name)} onMouseEnter={() => setHover(c.name)} onMouseLeave={() => setHover(null)}
                    className="w-full grid grid-cols-[minmax(0,140px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: c.name === picked ? '#F3EEE6' : 'transparent' }}>
                    <span className="text-[14px] truncate" style={{ fontWeight: c.name === picked ? 700 : 400 }}>{c.name}</span>
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 rounded-r" style={{ width: `${(Math.abs(v ?? 0) / max) * 80}%`, minWidth: 2, background: v == null ? RULE : v < 0 ? TEAL : shade(v), border: `1px solid ${v != null && v >= 0 && v < cuts[1] ? '#DFC9BB' : 'transparent'}`, transition: 'width 400ms, background 400ms' }} />
                      <span className="text-[14px] tabular-nums font-bold">{v != null ? `${v < 0 && Number(Math.abs(v).toFixed(key === 'monthly' ? 2 : 1)) > 0 ? '−' : ''}${n(Math.abs(v))}%` : '—'}</span>
                    </span>
                  </button>
                );
              })}
              <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? `Fixed order: from the highest to the lowest rise in the year to ${label(lastM)}. Green bars are price falls.` : `Orden fijo: de mayor a menor alza en el año hasta ${label(lastM)}. Las barras verdes son caídas de precios.`}</p>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? `${cur.name} over time` : `Evolución de ${cur.name}`}: {n(cur[key][lastM])}%</h2>
          <p className="text-[15px] mb-4 max-w-3xl" style={{ color: SOFT }}>
            {key === 'monthly' ? (en ? 'Monthly change.' : 'Variación mensual.') : (en ? 'Change over the last twelve months.' : 'Variación de los últimos doce meses.')}{' '}
            {en ? 'Peru' : 'Perú'}: {n(data.national[key][lastM])}%.
          </p>
          <LiveChart id={`city-${cur.name}-${key}`} points={line} en={en} dec={key === 'monthly' ? 2 : 1} suf="%" height={300} color={INK} ranges={false}
            cite={{ what: `${en ? 'Inflation in' : 'Inflación en'} ${cur.name}, ${key === 'monthly' ? (en ? 'change in the month' : 'variación mensual') : (en ? 'change over twelve months' : 'variación en doce meses')}`, source: 'INEI' }} />
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI, monthly price report. The figures are for cities, not departments. ' : 'Fuente: INEI, informe técnico de precios. Las cifras corresponden a ciudades, no a departamentos. '}
          <a href="/assets/data/inflation_cities.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
