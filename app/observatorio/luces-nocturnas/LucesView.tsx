'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';

/* Data: scripts/update_ntl_if_due.py in the data repository (NASA Black Marble, monthly since 2012).
   smooth = average of the last twelve months, which removes the seasons and the cloudy months;
   yoy = change of that average against a year before; per_thousand_people = light per thousand inhabitants. */
interface Dep { code: string; name: string; population_2020: number | null; monthly: Record<string, number>; smooth: Record<string, number>; yoy: Record<string, number>; yoy3: Record<string, number>; per_thousand_people: number | null; annual: Record<string, number>; margin_1y?: number; margin_3y?: number; pending_1y?: boolean; pending_3y?: boolean; noaa20?: { month: string; change_1y: number | null; change_3y: number | null } }
interface Data {
  metadata: { first_month: string; last_month: string; months_without_image: string[]; smooth_last: string; margin_1y: number; margin_3y: number; second_sensor?: { month: string; same_month_as_page: boolean } };
  national: { smooth: Record<string, number>; yoy: Record<string, number> };
  validation: { r2_cross_section?: number; cross_section_year?: number; r2_growth?: number; growth_years?: string };
  departments: Dep[];
}
type Tab = 'donde' | 'cambio' | 'departamento' | 'sirve';
const TABS: { key: Tab; es: string; en: string }[] = [
  { key: 'donde', es: 'Dónde hay más luz', en: 'Where there is most light' },
  { key: 'cambio', es: 'Dónde aumentó y dónde bajó', en: 'Where it rose and where it fell' },
  { key: 'departamento', es: 'Un departamento, mes a mes', en: 'One department, month by month' },
  { key: 'sirve', es: 'Para qué sirve y para qué no', en: 'What it is good for and what not' },
];
const INK = '#2D3142', SOFT = '#5F605B', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* Night palette: departments are drawn on a night sky; more light is brighter amber, as seen from the satellite. */
const NIGHT = '#141A2E', NIGHT_EDGE = '#2A3150', NIGHT_EMPTY = '#232842', AMBER = '#D9962B', BLUE = '#3F6FB0';
const SEQ = ['#3A3850', '#6B5428', '#A8741F', '#E6A62E', '#FFE08A'];                       // little light dark, much light bright yellow
const DIV = [BLUE, '#8FB0D8', '#3A3F55', '#D9962B', '#FFD56B'];                            // falls blue, rises amber, dark grey = no clear change
const FLAT_BAR = '#B3B3BF';
const HATCH = 'repeating-linear-gradient(45deg, #232842 0 3px, #5A6080 3px 5px)';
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
  const [span, setSpan] = useState<1 | 3>(1);
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => setShapes(fc.features.map((ft: any) => {
      const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
      return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
    }))).catch(() => setShapes([]));
  }, []);

  const M = data.metadata, last = M.smooth_last;
  const month = (ym: string) => `${(en ? MON : MES)[Number(ym.slice(5)) - 1]}${en ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const by = useMemo(() => Object.fromEntries(data.departments.map(d => [d.name, d])), [data]);
  const chip = (on: boolean) => ({ background: on ? NIGHT : 'white', color: on ? '#FFE08A' : INK, border: `1px solid ${on ? NIGHT : RULE}`, fontWeight: on ? 700 : 400 });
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
  /* A change smaller than the margin is within what the satellite's own noise produces (clouds, storms, smoke), so it is
     drawn grey and not counted as a rise or a fall. */
  /* Each department has its own margin (a cloudy jungle department moves more than the coast); a department whose latest
     months are still unconfirmed (a dark or flaring month waiting for the next image) is shown apart and not counted. */
  const mg = (d: Dep) => (span === 1 ? d.margin_1y ?? M.margin_1y : d.margin_3y ?? M.margin_3y);
  const pend = (d: Dep) => (span === 1 ? d.pending_1y : d.pending_3y) === true;
  const chg = (d: Dep) => (span === 1 ? d.yoy : d.yoy3)[last];
  const change = [...data.departments].filter(d => chg(d) != null && !pend(d)).sort((a, b) => chg(b) - chg(a));
  const pending = data.departments.filter(d => chg(d) != null && pend(d));
  const div = (d: Dep) => { const v = chg(d), m = mg(d); return v <= -2 * m ? DIV[0] : v < -m ? DIV[1] : v <= m ? DIV[2] : v < 2 * m ? DIV[3] : DIV[4]; };
  const cmax = Math.max(...change.map(d => Math.max(Math.abs(chg(d)), mg(d))), 1);
  const up = change.filter(d => chg(d) > mg(d)).length, down = change.filter(d => chg(d) < -mg(d)).length;
  const flat = change.length - up - down;
  const mgs = change.map(mg), mlo = Math.min(...mgs, 99), mhi = Math.max(...mgs, 0);
  const base = (() => { const [y, m] = last.split('-').map(Number); return `${y - span}-${String(m).padStart(2, '0')}`; })();
  /* Second satellite: NASA flies the same instrument on NOAA-20; Qhawarina processes its images the same way. A
     department counts as agreeing when both readings fall on the same side of the same margin. */
  const second = M.second_sensor?.same_month_as_page === true;
  const cat = (v: number, m: number) => (v > m ? 1 : v < -m ? -1 : 0);
  const other = (d: Dep, h: number) => (h === 1 ? d.noaa20?.change_1y : d.noaa20?.change_3y) ?? null;
  const both = (dir: 1 | -1) => change.filter(d => { const o = other(d, span); return o != null && cat(chg(d), mg(d)) === dir && cat(o, mg(d)) === dir; });
  const listNames = (ds: Dep[]) => { const n = ds.map(d => nice(d.name)); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} ${en ? 'and' : 'y'} ${n[n.length - 1]}`; };
  const secondLine = (() => {
    if (!second || up + down === 0) return null;
    const bu = both(1), bd = both(-1);
    const part = (k: Dep[], total: number, dir: 1 | -1) => {
      if (total === 0) return '';
      const word = dir === 1 ? (en ? 'rises' : 'aumentos') : (en ? 'falls' : 'caídas');
      if (k.length === 0) return en ? `None of the clear ${word} is also seen by NASA\u2019s second satellite (NOAA-20).` : `Ninguna de esas ${dir === 1 ? 'subidas' : 'caídas'} aparece también en el segundo satélite de la NASA (NOAA-20).`;
      if (k.length <= 5) {
        const rest = change.filter(d => cat(chg(d), mg(d)) === dir && !k.includes(d));
        const tail = rest.length === 0 ? '' : rest.length <= 5
          ? (en ? ` In ${listNames(rest)} only Suomi-NPP, the satellite this page uses, sees it.` : ` En ${listNames(rest)} solo lo marca Suomi-NPP, el satélite que usa esta página.`)
          : (en ? ` In the other ${rest.length} only Suomi-NPP, the satellite this page uses, sees it.` : ` En los otros ${rest.length} solo lo marca Suomi-NPP, el satélite que usa esta página.`);
        return (en ? `${listNames(k)} show${k.length === 1 ? 's' : ''} ${word} beyond the margin of noise in both NASA satellites that measure night light (Suomi-NPP and NOAA-20).` : `${listNames(k)} ${k.length === 1 ? 'registra' : 'registran'} ${word} de luz que superan el margen de ruido en los dos satélites de la NASA que miden la luz nocturna (Suomi-NPP y NOAA-20).`) + tail;
      }
      return en ? `In ${k.length} of those ${total} departments NASA\u2019s second satellite (NOAA-20) also sees a clear ${dir === 1 ? 'rise' : 'fall'}.` : `En ${k.length} de esos ${total} departamentos el segundo satélite de la NASA (NOAA-20) también ve ${dir === 1 ? 'una subida' : 'una caída'} clara.`;
    };
    return [part(bu, up, 1), part(bd, down, -1)].filter(Boolean).join(' ');
  })();
  const deptSecond = (() => {
    if (!second || !cur || cur.pending_1y) return null;
    const v = cur.yoy[last], o = cur.noaa20?.change_1y, m = cur.margin_1y ?? M.margin_1y;
    if (v == null || o == null) return null;
    const a = cat(v, m), b = cat(o, m);
    if (a === b && a === 0) return en ? `Neither of NASA\u2019s two satellites shows a clear change in a year (Suomi-NPP, the one this page uses, ${signed(v)}; NOAA-20, ${signed(o)}).` : `Ninguno de los dos satélites de la NASA muestra un cambio claro en un año (Suomi-NPP, el que usa esta página, ${signed(v)}; NOAA-20, ${signed(o)}).`;
    if (a === b) return en ? `NASA\u2019s two satellites agree on the ${a === 1 ? 'rise' : 'fall'}: ${signed(v)} with Suomi-NPP, the one this page uses, and ${signed(o)} with NOAA-20.` : `Los dos satélites de la NASA coinciden en ${a === 1 ? 'la subida' : 'la caída'}: ${signed(v)} con Suomi-NPP, el que usa esta página, y ${signed(o)} con NOAA-20.`;
    return en ? `NASA\u2019s two satellites do not agree: Suomi-NPP, the one this page uses, reads ${signed(v)} and NOAA-20 ${signed(o)}; only one passes the margin of noise of ${m} points.` : `Los dos satélites de la NASA no coinciden: Suomi-NPP, el que usa esta página, marca ${signed(v)} y NOAA-20, ${signed(o)}; solo uno pasa el margen de ruido de ${m} puntos.`;
  })();

  /* one department */
  const points = useMemo(() => {
    if (!cur) return [];
    if (view === 'long') return Object.entries(cur.annual).sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ d, v }));
    return Object.entries(cur[view]).sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ d, v }));
  }, [cur, view]);

  const Map = ({ colour, value, label }: { colour: (d: Dep) => string; value: (d: Dep) => string; label: string }) => (
    <div className="rounded-xl p-3 sm:p-4 self-start" style={{ background: NIGHT }}>
      <div className="flex items-baseline justify-between mb-1 gap-3">
        <span className="text-[14px] font-bold" style={{ color: '#F2B53A' }}>qhawarina.pe</span>
        <span className="text-[14px] text-right" style={{ color: '#C9CCDA' }}>{shown && <><b style={{ color: 'white' }}>{nice(shown.name)}</b> · {value(shown)}</>}</span>
      </div>
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        <defs><pattern id="porconfirmar" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill={NIGHT_EMPTY} /><line x1="0" y1="0" x2="0" y2="6" stroke="#5A6080" strokeWidth="2" /></pattern></defs>
        {shapes.map(s => { const d = by[s.name]; return <path key={s.name} d={s.d} fill={d ? colour(d) : NIGHT_EMPTY} stroke={NIGHT_EDGE} strokeWidth="1" style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(s.name)} onClick={() => d && setPicked(s.name)} />; })}
        {shapes.filter(s => s.name === picked || s.name === hover).map(s => <path key={`o-${s.name}`} d={s.d} fill="none" stroke="white" strokeWidth="2" pointerEvents="none" />)}
      </svg>
    </div>
  );

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: '#A8741F' }}>{en ? 'Night lights' : 'Luces nocturnas'}</p>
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
                    <span className="flex items-center gap-2"><span className="h-3.5 rounded-r" style={{ width: `${((val(d) as number) / maxV) * 80}%`, minWidth: 2, background: seq(val(d) as number), border: '1px solid #2A3150' }} /><span className="text-[14px] tabular-nums font-bold">{fmtV(val(d) as number)}</span></span>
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
              {up + down === 0
                ? (en ? `In ${span === 1 ? 'a year' : 'three years'}, no department\u2019s light changed beyond the satellite\u2019s noise` : `En ${span === 1 ? 'un año' : 'tres años'}, la luz de ningún departamento cambió más allá del ruido del satélite`)
                : down === 0
                ? (en ? `In ${span === 1 ? 'a year' : 'three years'}, light clearly rose in ${up === change.length ? `all ${up}` : up} ${up === 1 ? 'department' : 'departments'}` : `En ${span === 1 ? 'un año' : 'tres años'}, la luz subió con claridad en ${up === change.length ? `los ${up}` : up} ${up === 1 ? 'departamento' : 'departamentos'}`)
                : up === 0
                ? (en ? `In ${span === 1 ? 'a year' : 'three years'}, light clearly fell in ${down === change.length ? `all ${down}` : down} ${down === 1 ? 'department' : 'departments'}` : `En ${span === 1 ? 'un año' : 'tres años'}, la luz bajó con claridad en ${down === change.length ? `los ${down}` : down} ${down === 1 ? 'departamento' : 'departamentos'}`)
                : (en ? `In ${span === 1 ? 'a year' : 'three years'}, light clearly rose in ${up} ${up === 1 ? 'department' : 'departments'} and clearly fell in ${down}` : `En ${span === 1 ? 'un año' : 'tres años'}, la luz subió con claridad en ${up} ${up === 1 ? 'departamento' : 'departamentos'} y bajó con claridad en ${down}`)}
            </h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? `Average light of the twelve months to ${month(last)} against the twelve months to ${month(base)}. Clouds, storms and smoke move the satellite\u2019s reading, more where it rains a lot. Each department has its own margin of noise (from ${num(en, mlo, 0)}% to ${num(en, mhi, 0)}%), and changes within it are shown in grey: that is the case in ${flat} ${flat === 1 ? 'department' : 'departments'}.`
                : `Luz promedio de los doce meses hasta ${month(last)} frente a los doce meses hasta ${month(base)}. Las nubes, las tormentas y el humo mueven la lectura del satélite, más donde llueve mucho. Cada departamento tiene su propio margen de ruido (de ${num(en, mlo, 0)}% a ${num(en, mhi, 0)}%), y los cambios dentro de él van en gris: es el caso de ${flat} ${flat === 1 ? 'departamento' : 'departamentos'}.`}
            </p>
            {secondLine && <p className="text-[16px] -mt-2 mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{secondLine}</p>}
            <div className="flex flex-wrap gap-2 mb-5" role="group">
              <button onClick={() => setSpan(1)} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(span === 1)}>{en ? 'In one year' : 'En un año'}</button>
              <button onClick={() => setSpan(3)} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(span === 3)}>{en ? 'In three years' : 'En tres años'}</button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px),1fr] gap-10">
              <Map colour={d => chg(d) == null ? NIGHT_EMPTY : pend(d) ? 'url(#porconfirmar)' : div(d)} value={d => chg(d) == null ? (en ? 'no figure' : 'sin dato') : pend(d) ? (en ? 'to be confirmed' : 'por confirmar') : signed(chg(d))} label={en ? 'Map of the change in night light by department' : 'Mapa del cambio de la luz nocturna por departamento'} />
              <div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-2 text-[14px]">
                  <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: AMBER }} />{en ? 'Rose' : 'Aumentó'}</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: BLUE }} />{en ? 'Fell' : 'Bajó'}</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: FLAT_BAR }} />{en ? 'No clear change' : 'Sin cambio claro'}</span>
                  {pending.length > 0 && <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: HATCH, border: '1px solid #CFC9BF' }} />{en ? 'To be confirmed' : 'Por confirmar'}</span>}
                </div>
                {change.map(d => {
                  const v = chg(d), margin = mg(d), w = (Math.abs(v) / cmax) * 40, clear = Math.abs(v) > margin;
                  return (
                    <button key={d.code} onClick={() => setPicked(d.name)} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)} className="w-full grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: d.name === picked ? '#F3EEE6' : 'transparent' }}>
                      <span className="text-[14px] truncate" style={{ fontWeight: d.name === picked ? 700 : 400 }}>{nice(d.name)}</span>
                      <span className="relative block h-5">
                        <span className="absolute top-0 bottom-0" style={{ left: `${50 - (margin / cmax) * 40}%`, width: `${(margin / cmax) * 80}%`, background: '#EFE9DF' }} />
                        <span className="absolute top-0 bottom-0" style={{ left: '50%', width: 1, background: INK, opacity: 0.45 }} />
                        <span className="absolute top-[3px] h-3.5" style={{ [v < 0 ? 'right' : 'left']: '50%', width: `${w}%`, minWidth: 2, background: !clear ? FLAT_BAR : v < 0 ? BLUE : AMBER, borderRadius: v < 0 ? '4px 0 0 4px' : '0 4px 4px 0' }} />
                        <span className="absolute top-0 text-[14px] tabular-nums font-bold" style={v < 0 ? { right: `calc(50% + ${w}% + 6px)` } : { left: `calc(50% + ${w}% + 6px)` }}>{signed(v)}</span>
                      </span>
                    </button>
                  );
                })}
                {pending.length > 0 && <p className="text-[14px] mt-3" style={{ color: INK }}>{en ? `To be confirmed: ${pending.map(d => nice(d.name)).join(', ')}. The latest image came out much darker or brighter than usual over most of ${pending.length === 1 ? 'that department' : 'those departments'}, which is usually clouds or storms. The figure is shown once the next image confirms or corrects it.` : `Por confirmar: ${pending.map(d => nice(d.name)).join(', ')}. La última imagen salió mucho más oscura o más brillante que de costumbre en casi todo ${pending.length === 1 ? 'el departamento' : 'esos departamentos'}, algo que suele deberse a nubes o tormentas. La cifra se mostrará cuando la siguiente imagen la confirme o la corrija.`}</p>}
                <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'The pale band marks each department\u2019s margin of noise. A change in light is not a change in the economy: a new road, a mine or a power line also move it.' : 'La franja clara marca el margen de ruido de cada departamento. Un cambio en la luz no es un cambio en la economía: una carretera nueva, una mina o una línea eléctrica también la mueven.'}</p>
              </div>
            </div>
          </section>
        )}

        {tab === 'departamento' && cur && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{nice(cur.name)}{cur.yoy[last] == null ? '' : cur.pending_1y ? (en ? ': latest figure to be confirmed' : ': última cifra por confirmar') : Math.abs(cur.yoy[last]) <= (cur.margin_1y ?? M.margin_1y) ? (en ? ': no clear change in a year' : ': sin cambio claro en un año') : `: ${signed(cur.yoy[last])} ${en ? 'in a year' : 'en un año'}`}</h2>
            {deptSecond && <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{deptSecond}</p>}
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
                  : (en ? 'Average light of each whole year since 2012, when the current satellite sensor began.' : 'Luz promedio de cada año completo desde 2012, cuando empezó el sensor actual del satélite.')}
            </p>
            <LiveChart id={`ntl-${cur.code}-${view}`} points={points} en={en} dec={0} height={320} color={AMBER} ranges={false} />
            <p className="text-[13px] mt-2 max-w-3xl" style={{ color: SOFT }}>{en ? `Units of light added over the department. Dim background below one unit is left out and, district by district, episodes of up to six months that jump to more than twice or under half of the two years around them (storms, smoke) and then come back are replaced by the line between the months on either side. A change that lasts longer, such as a new mine, is kept. The rule cannot tell a real blackout of a few months from an artefact, and would smooth it out.${M.months_without_image.length ? ` ${M.months_without_image.length} months have no valid image and are bridged the same way.` : ''}` : `Unidades de luz sumadas sobre el departamento. Se deja fuera el fondo tenue de menos de una unidad y, distrito por distrito, los episodios de hasta seis meses que saltan a más del doble o a menos de la mitad de los dos años que los rodean (tormentas, humo) y luego vuelven se reemplazan por la recta entre los meses de antes y de después. Un cambio que dura más, como una mina nueva, se conserva. La regla no distingue un apagón real de pocos meses de un error del satélite, y lo suavizaría.${M.months_without_image.length ? ` ${M.months_without_image.length} meses no tienen imagen válida y se unen de la misma forma.` : ''}`}</p>
          </section>
        )}

        {tab === 'sirve' && (
          <section className="max-w-3xl">
            <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'Light says where things are, not how fast the economy grows' : 'La luz dice dónde están las cosas, no qué tan rápido crece la economía'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '2.8rem', lineHeight: 1 }}>{data.validation.r2_cross_section != null ? `${num(en, data.validation.r2_cross_section * 100, 0)}%` : '—'}</p>
                <p className="text-[15px] mt-2">{en ? `of the differences in GDP between departments in ${data.validation.cross_section_year ?? ''} go together with their differences in light. Where there is more light there is more economy.` : `de las diferencias de PBI entre departamentos en ${data.validation.cross_section_year ?? ''} van de la mano con sus diferencias de luz. Donde hay más luz hay más economía.`}</p>
              </div>
              <div className="pt-4" style={{ borderTop: `3px solid ${AMBER}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '2.8rem', lineHeight: 1, color: '#A8741F' }}>{data.validation.r2_growth != null ? `${num(en, data.validation.r2_growth * 100, 0)}%` : '—'}</p>
                <p className="text-[15px] mt-2">{en ? `of the changes in GDP from one year to the next (${data.validation.growth_years ?? ''}). Knowing that a department’s light rose says almost nothing about whether its economy grew.` : `de los cambios del PBI de un año al siguiente (${data.validation.growth_years ?? ''}). Saber que la luz de un departamento subió no dice casi nada sobre si su economía creció.`}</p>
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
