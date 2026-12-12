'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';

/* Data: scripts/update_ntl_if_due.py in the data repository (NASA Black Marble, monthly since 2012).
   smooth = average of the last twelve months, which removes the seasons and the cloudy months;
   yoy = change of that average against a year before; per_thousand_people = light per thousand inhabitants. */
interface Dep { code: string; name: string; population_2020: number | null; monthly: Record<string, number>; smooth: Record<string, number>; yoy: Record<string, number>; per_thousand_people: number | null; long: Record<string, number> }
interface Data {
  metadata: { first_month: string; last_month: string; months_without_image: string[]; smooth_last: string };
  national: { smooth: Record<string, number>; yoy: Record<string, number> };
  validation: { r2_cross_section_2019?: number; r2_growth?: number };
  departments: Dep[];
}
type Tab = 'donde' | 'cambio' | 'departamento' | 'sirve';
const TABS: { key: Tab; es: string; en: string }[] = [
  { key: 'donde', es: 'Dónde hay más luz', en: 'Where there is most light' },
  { key: 'cambio', es: 'Dónde aumentó y dónde bajó', en: 'Where it rose and where it fell' },
  { key: 'departamento', es: 'Un departamento, mes a mes', en: 'One department, month by month' },
  { key: 'sirve', es: 'Para qué sirve y para qué no', en: 'What it is good for and what not' },
];
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SEQ = ['#F6E7DD', '#EBC3AD', '#DC9475', '#C65D3E', '#8A3520'];                       // one hue: more light is darker
const DIV = ['#1F776C', '#A9D3CC', '#EFE9DF', '#E8B79F', '#C65D3E'], DCUTS = [-10, -2, 2, 10]; // falls green, rises terracotta
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W, py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const NICE: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();

export default function LucesView({ data, en }: { data: Data; en: boolean }) {
  const [tab, setTab] = useState<Tab>('donde');
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1) as Tab; if (TABS.some(t => t.key === h)) setTab(h); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (t: Tab) => { setTab(t); window.history.replaceState(null, '', `#${t}`); };
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [measure, setMeasure] = useState<'per' | 'total'>('per');
  const [picked, setPicked] = useState('LIMA');
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState<'smooth' | 'monthly' | 'long'>('smooth');
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => setShapes(fc.features.map((ft: any) => {
      const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
      return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
    }))).catch(() => setShapes([]));
  }, []);

  const M = data.metadata, last = M.smooth_last;
  const month = (ym: string) => `${(en ? MON : MES)[Number(ym.slice(5)) - 1]}${en ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const by = useMemo(() => Object.fromEntries(data.departments.map(d => [d.name, d])), [data]);
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const signed = (v: number) => `${Number(Math.abs(v).toFixed(1)) === 0 ? '' : v < 0 ? '−' : '+'}${num(en, Math.abs(v), 1)}%`;
  const cur = by[picked], shown = by[hover ?? picked];

  /* where there is most light */
  const total = data.departments.reduce((s, d) => s + (d.smooth[last] ?? 0), 0);
  const val = (d: Dep) => measure === 'per' ? d.per_thousand_people : (100 * (d.smooth[last] ?? 0)) / total;
  const ranked = [...data.departments].filter(d => val(d) != null).sort((a, b) => (val(b) as number) - (val(a) as number));
  const cutsSeq = useMemo(() => { const v = ranked.map(d => val(d) as number).sort((a, b) => a - b); return [0.2, 0.4, 0.6, 0.8].map(q => v[Math.floor(q * v.length)]); }, [ranked]);   // five groups of five departments
  const seq = (v: number) => SEQ[cutsSeq.filter(c => v >= c).length];
  const maxV = Math.max(...ranked.map(d => val(d) as number), 0.001);
  const fmtV = (v: number) => measure === 'per' ? num(en, v, 1) : `${num(en, v, 1)}%`;
  const lima = by.LIMA;

  /* where it rose and where it fell */
  const change = [...data.departments].filter(d => d.yoy[last] != null).sort((a, b) => b.yoy[last] - a.yoy[last]);
  const div = (v: number) => DIV[DCUTS.filter(c => v >= c).length];
  const cmax = Math.max(...change.map(d => Math.abs(d.yoy[last])), 1);
  const nat = data.national.yoy[last];
  const up = change.filter(d => d.yoy[last] > 2).length, down = change.filter(d => d.yoy[last] < -2).length;

  /* one department */
  const points = useMemo(() => {
    if (!cur) return [];
    if (view === 'long') return Object.entries(cur.long).sort(([a], [b]) => a.localeCompare(b)).filter(([y]) => Number(y) >= 2014).map(([d, v]) => ({ d, v }));
    return Object.entries(cur[view]).sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ d, v }));
  }, [cur, view]);

  const Map = ({ colour, value, label }: { colour: (d: Dep) => string; value: (d: Dep) => string; label: string }) => (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
        <span className="text-[14px]" style={{ color: SOFT }}>{shown && <><b style={{ color: INK }}>{nice(shown.name)}</b> · {value(shown)}</>}</span>
      </div>
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {shapes.map(s => { const d = by[s.name]; return <path key={s.name} d={s.d} fill={d ? colour(d) : '#EFECE6'} stroke="#FAF8F4" strokeWidth="1" style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(s.name)} onClick={() => d && setPicked(s.name)} />; })}
        {shapes.filter(s => s.name === picked || s.name === hover).map(s => <path key={`o-${s.name}`} d={s.d} fill="none" stroke={INK} strokeWidth="2" pointerEvents="none" />)}
      </svg>
    </div>
  );

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Night lights' : 'Luces nocturnas'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'How Peru lights up at night' : 'Cómo se ilumina el Perú de noche'}</h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? `A NASA satellite measures the artificial light of every corner of the country each night. The light shows where there are cities, roads and mines, and how that changes. It does not measure how much an economy grows from one year to the next. Figures up to ${month(M.last_month)}.`
            : `Un satélite de la NASA mide cada noche la luz artificial de cada rincón del país. La luz muestra dónde hay ciudades, carreteras y minas, y cómo cambia eso. No mide cuánto crece una economía de un año a otro. Cifras hasta ${month(M.last_month)}.`}
        </p>
        <div className="flex flex-wrap gap-2 mb-9" role="tablist">
          {TABS.map(t => <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => go(t.key)} className="text-[15px] px-4 py-2 rounded-full" style={chip(tab === t.key)}>{en ? t.en : t.es}</button>)}
        </div>

        {tab === 'donde' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>
              {measure === 'per'
                ? (en ? `${nice(ranked[0].name)} has the most light per inhabitant` : `${nice(ranked[0].name)} tiene la mayor luz por habitante`)
                : (en ? `Lima gives off ${num(en, (100 * (lima.smooth[last] ?? 0)) / total, 0)} of every 100 units of the country’s light` : `Lima emite ${num(en, (100 * (lima.smooth[last] ?? 0)) / total, 0)} de cada 100 unidades de luz del país`)}
            </h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {measure === 'per'
                ? (en ? 'Light divided by population. Mining departments with few people come out on top: a mine lit all night weighs a lot where few live.' : 'Luz dividida entre la población. Arriba salen departamentos mineros con poca gente: una mina iluminada toda la noche pesa mucho donde vive poca población.')
                : (en ? 'Share of each department in the country’s total light. It follows the size of the cities.' : 'Parte de cada departamento en la luz total del país. Sigue el tamaño de las ciudades.')}
            </p>
            <div className="flex flex-wrap gap-2 mb-5" role="group">
              <button onClick={() => setMeasure('per')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(measure === 'per')}>{en ? 'Light per inhabitant' : 'Luz por habitante'}</button>
              <button onClick={() => setMeasure('total')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(measure === 'total')}>{en ? 'Share of the country’s light' : 'Parte de la luz del país'}</button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px),1fr] gap-10">
              <Map colour={d => seq(val(d) as number)} value={d => fmtV(val(d) as number)} label={en ? 'Map of night light by department' : 'Mapa de la luz nocturna por departamento'} />
              <div>
                {ranked.map(d => (
                  <button key={d.code} onClick={() => setPicked(d.name)} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)} className="w-full grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: d.name === picked ? '#F3EEE6' : 'transparent' }}>
                    <span className="text-[14px] truncate" style={{ fontWeight: d.name === picked ? 700 : 400 }}>{nice(d.name)}</span>
                    <span className="flex items-center gap-2"><span className="h-3.5 rounded-r" style={{ width: `${((val(d) as number) / maxV) * 80}%`, minWidth: 2, background: seq(val(d) as number), border: '1px solid #DFC9BB' }} /><span className="text-[14px] tabular-nums font-bold">{fmtV(val(d) as number)}</span></span>
                  </button>
                ))}
                <p className="text-[13px] mt-2" style={{ color: SOFT }}>{measure === 'per' ? (en ? `Units of light per thousand inhabitants, average of the twelve months to ${month(last)}. Population of 2020. The unit only serves to compare departments.` : `Unidades de luz por cada mil habitantes, promedio de los doce meses hasta ${month(last)}. Población de 2020. La unidad solo sirve para comparar departamentos.`) : (en ? `Per cent of the national total, average of the twelve months to ${month(last)}.` : `Porcentaje del total nacional, promedio de los doce meses hasta ${month(last)}.`)}</p>
              </div>
            </div>
          </section>
        )}

        {tab === 'cambio' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>
              {en ? `In a year, light rose in ${up} departments and fell in ${down}` : `En un año, la luz aumentó en ${up} departamentos y bajó en ${down}`}
            </h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? `Average light of the twelve months to ${month(last)} against the twelve months before. In the country as a whole: ${signed(nat)}. Comparing whole years avoids confusing the rainy season, when clouds hide the light, with a real change.`
                : `Luz promedio de los doce meses hasta ${month(last)} frente a los doce meses anteriores. En todo el país: ${signed(nat)}. Comparar años completos evita confundir la temporada de lluvias, cuando las nubes tapan la luz, con un cambio real.`}
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px),1fr] gap-10">
              <Map colour={d => d.yoy[last] != null ? div(d.yoy[last]) : '#EFECE6'} value={d => d.yoy[last] != null ? signed(d.yoy[last]) : (en ? 'no figure' : 'sin dato')} label={en ? 'Map of the change in night light by department' : 'Mapa del cambio de la luz nocturna por departamento'} />
              <div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-2 text-[14px]">
                  <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TERRA }} />{en ? 'Rose' : 'Aumentó'}</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TEAL }} />{en ? 'Fell' : 'Bajó'}</span>
                </div>
                {change.map(d => {
                  const v = d.yoy[last], w = (Math.abs(v) / cmax) * 40;
                  return (
                    <button key={d.code} onClick={() => setPicked(d.name)} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)} className="w-full grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: d.name === picked ? '#F3EEE6' : 'transparent' }}>
                      <span className="text-[14px] truncate" style={{ fontWeight: d.name === picked ? 700 : 400 }}>{nice(d.name)}</span>
                      <span className="relative block h-5">
                        <span className="absolute top-0 bottom-0" style={{ left: '50%', width: 1, background: INK, opacity: 0.45 }} />
                        <span className="absolute top-[3px] h-3.5" style={{ [v < 0 ? 'right' : 'left']: '50%', width: `${w}%`, minWidth: 2, background: v < 0 ? TEAL : TERRA, borderRadius: v < 0 ? '4px 0 0 4px' : '0 4px 4px 0' }} />
                        <span className="absolute top-0 text-[14px] tabular-nums font-bold" style={v < 0 ? { right: `calc(50% + ${w}% + 6px)` } : { left: `calc(50% + ${w}% + 6px)` }}>{signed(v)}</span>
                      </span>
                    </button>
                  );
                })}
                <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'A change in light is not a change in the economy. In departments with little light, a new road, a mine or a few cloudy months move the figure a lot.' : 'Un cambio en la luz no es un cambio en la economía. En departamentos con poca luz, una carretera nueva, una mina o unos meses nublados mueven mucho la cifra.'}</p>
              </div>
            </div>
          </section>
        )}

        {tab === 'departamento' && cur && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{nice(cur.name)}{cur.yoy[last] != null ? `: ${signed(cur.yoy[last])} ${en ? 'in a year' : 'en un año'}` : ''}</h2>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <select value={picked} onChange={e => setPicked(e.target.value)} aria-label={en ? 'Department' : 'Departamento'} className="px-3 py-2 rounded-lg bg-white text-[15px]" style={{ border: `1px solid ${RULE}` }}>
                {[...data.departments].sort((a, b) => nice(a.name).localeCompare(nice(b.name), 'es')).map(d => <option key={d.code} value={d.name}>{nice(d.name)}</option>)}
              </select>
              <button onClick={() => setView('smooth')} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(view === 'smooth')}>{en ? 'Average of 12 months' : 'Promedio de 12 meses'}</button>
              <button onClick={() => setView('monthly')} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(view === 'monthly')}>{en ? 'Each month' : 'Cada mes'}</button>
              <button onClick={() => setView('long')} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(view === 'long')}>{en ? 'By year' : 'Por año'}</button>
            </div>
            <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {view === 'smooth'
                ? (en ? 'Each point is the average light of the last twelve months. It is the clearest way to see the direction.' : 'Cada punto es la luz promedio de los últimos doce meses. Es la forma más clara de ver hacia dónde va.')
                : view === 'monthly'
                  ? (en ? 'Light measured in each month. It rises and falls with the seasons: in the rainy months clouds hide part of the light.' : 'Luz medida en cada mes. Sube y baja con las estaciones: en los meses de lluvia las nubes tapan parte de la luz.')
                  : (en ? 'Light of each whole year since 2014, when the current satellite sensor began.' : 'Luz de cada año completo desde 2014, cuando empezó el sensor actual del satélite.')}
            </p>
            <LiveChart id={`ntl-${cur.code}-${view}`} points={points} en={en} dec={0} height={320} color={INK} ranges={false} />
            <p className="text-[13px] mt-2 max-w-3xl" style={{ color: SOFT }}>{en ? `Units of light added over the department. ${M.months_without_image.length} months between 2013 and 2017 have no valid image and are bridged with a straight line.` : `Unidades de luz sumadas sobre el departamento. ${M.months_without_image.length} meses entre 2013 y 2017 no tienen imagen válida y se unen con una recta.`}</p>
          </section>
        )}

        {tab === 'sirve' && (
          <section className="max-w-3xl">
            <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'Light says where things are, not how fast the economy grows' : 'La luz dice dónde están las cosas, no qué tan rápido crece la economía'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '2.8rem', lineHeight: 1 }}>{data.validation.r2_cross_section_2019 != null ? `${num(en, data.validation.r2_cross_section_2019 * 100, 0)}%` : '—'}</p>
                <p className="text-[15px] mt-2">{en ? 'of the differences in credit between departments in 2019 go together with their differences in light. Where there is more light there is more economy.' : 'de las diferencias de crédito entre departamentos en 2019 van de la mano con sus diferencias de luz. Donde hay más luz hay más economía.'}</p>
              </div>
              <div className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '2.8rem', lineHeight: 1, color: TERRA }}>{data.validation.r2_growth != null ? `${num(en, data.validation.r2_growth * 100, 0)}%` : '—'}</p>
                <p className="text-[15px] mt-2">{en ? 'of the changes from one year to the next. Knowing that a department’s light rose says nothing about whether its economy grew.' : 'de los cambios de un año al siguiente. Saber que la luz de un departamento subió no dice nada sobre si su economía creció.'}</p>
              </div>
            </div>
            {[
              { es: ['Sirve para', 'Ver dónde se concentra la actividad, cómo se extienden las ciudades, dónde llegó la electricidad y qué pasó en un apagón o en la cuarentena de 2020.'], en: ['Good for', 'Seeing where activity is concentrated, how cities spread, where electricity arrived and what happened in a blackout or in the 2020 lockdown.'] },
              { es: ['No sirve para', 'Estimar el crecimiento de un departamento ni anticipar el PBI. Qhawarina lo probó y lo dejó de usar para eso, y también para repartir la pobreza por distritos.'], en: ['Not good for', 'Estimating a department’s growth or anticipating GDP. Qhawarina tested it and stopped using it for that, and also for spreading poverty across districts.'] },
              { es: ['Por qué falla', 'Las minas subterráneas producen mucho y casi no emiten luz. La agricultura y la pesca ocurren de día. Las nubes de la selva y de la temporada de lluvias tapan la luz varios meses.'], en: ['Why it fails', 'Underground mines produce a lot and give off almost no light. Farming and fishing happen by day. Clouds over the jungle and in the rainy season hide the light for months.'] },
            ].map((r, i) => {
              const [k, v] = en ? r.en : r.es;
              return <div key={i} className="grid grid-cols-1 sm:grid-cols-[150px,1fr] gap-x-6 gap-y-1 py-3" style={{ borderTop: `1px solid ${RULE}` }}><p className="text-[15px] font-bold">{k}</p><p className="text-[16px]" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{v}</p></div>;
            })}
          </section>
        )}

        <p className="text-[14px] max-w-3xl mt-12" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: NASA, Black Marble monthly night-light product (VIIRS sensor), added by department by Qhawarina. NASA publishes each month a few weeks late and corrects it later, so the latest months can change. ' : 'Fuente: NASA, producto mensual de luces nocturnas Black Marble (sensor VIIRS), sumado por departamento por Qhawarina. La NASA publica cada mes con unas semanas de retraso y lo corrige después, así que los últimos meses pueden cambiar. '}
          <a href="/assets/data/ntl_departments.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
