'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { num } from '../../lib/fmt';

interface Indicator { key: string; name: { es: string; en: string }; unit: string; dec: number; higher_is_worse: boolean | null; source: string }
interface Dept { code: string; name: string; values: Record<string, number | null> }
interface Data { metadata: { year: number }; indicators: Indicator[]; departments: Dept[] }
interface Dengue { name: string; incidence_recent: number; cases_recent: number; cases_year: number }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DFD6', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const RAMP = ['#F4E3D3', '#EBC0A1', '#DD946D', '#C2633F', '#8E2F1B'];       // one hue, light to dark: darker is more
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W, py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const NICE: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();
/* Seventeen indicators are too many to offer at once: five subjects, and inside each only its own indicators. */
const THEMES: { key: string; es: string; en: string; keys: string[] }[] = [
  { key: 'dinero', es: 'Pobreza e ingresos', en: 'Poverty and income', keys: ['poverty', 'income'] },
  { key: 'trabajo', es: 'Trabajo', en: 'Work', keys: ['informality', 'farm_work', 'self_employed'] },
  { key: 'educacion', es: 'Educación y servicios', en: 'Education and services', keys: ['schooling', 'illiteracy', 'water', 'gas'] },
  { key: 'salud', es: 'Salud', en: 'Health', keys: ['anemia', 'stunting', 'teen_mothers', 'facility_births', 'dengue'] },
  { key: 'gente', es: 'Población', en: 'People', keys: ['indigenous', 'elderly', 'trust'] },
];

export default function DepartamentosView({ data, dengue, dengueWeeks, en }: { data: Data; dengue: Dengue[]; dengueWeeks: [number, number]; en: boolean }) {
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [key, setKey] = useState('poverty');
  const [whole, setWhole] = useState(false);          // the profile shows the chosen subject, or everything on request
  const theme = THEMES.find(t => t.keys.includes(key)) ?? THEMES[0];
  const [picked, setPicked] = useState('LIMA');
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => {
      setShapes(fc.features.map((ft: any) => {
        const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
        return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, i) => `${i ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
      }));
    }).catch(() => setShapes([]));
  }, []);

  // dengue joins the survey indicators so that the map can show it too
  const indicators: Indicator[] = useMemo(() => [...data.indicators,
    { key: 'dengue', name: { es: `Dengue: casos por 100 mil, semanas ${dengueWeeks[0]} a ${dengueWeeks[1]}`, en: `Dengue: cases per 100 thousand, weeks ${dengueWeeks[0]} to ${dengueWeeks[1]}` }, unit: '', dec: 0, higher_is_worse: true, source: 'CDC-MINSA' }], [data, dengueWeeks]);
  const depts: Dept[] = useMemo(() => {
    const dg = Object.fromEntries(dengue.map(d => [d.name, d.incidence_recent]));
    return data.departments.map(d => ({ ...d, values: { ...d.values, dengue: dg[d.name] ?? null } }));
  }, [data, dengue]);
  const ind = indicators.find(i => i.key === key)!;
  const by = useMemo(() => Object.fromEntries(depts.map(d => [d.name, d])), [depts]);
  const sorted = useMemo(() => depts.map(d => d.values[key]).filter((v): v is number => v != null).sort((a, b) => a - b), [depts, key]);
  const cls = (v: number | null | undefined) => v == null ? -1 : Math.min(RAMP.length - 1, Math.floor((sorted.filter(x => x < v).length / sorted.length) * RAMP.length));
  const fmt = (i: Indicator, v: number | null | undefined) => v == null ? '—' : `${i.unit === 'S/' ? 'S/ ' : ''}${num(en, v, i.dec)}${i.unit === '%' ? '%' : ''}`;
  const rankOf = (k: string, name: string) => {
    const vals = depts.filter(d => d.values[k] != null).sort((a, b) => (b.values[k] as number) - (a.values[k] as number));
    const mine = by[name]?.values[k];
    return { pos: mine == null ? 0 : vals.filter(d => (d.values[k] as number) > mine).length + 1, n: vals.length, min: vals[vals.length - 1]?.values[k] as number, max: vals[0]?.values[k] as number };
  };
  const cur = by[picked];
  const shown = hover ?? picked;
  const ranking = [...depts].filter(d => d.values[key] != null).sort((a, b) => (b.values[key] as number) - (a.values[key] as number));
  const maxV = ranking[0]?.values[key] as number || 1;

  return (
    <div style={{ background: PAPER, color: INK }}>
      <div className="max-w-[1200px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Peru by department' : 'El Perú por departamentos'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'Explore your department' : 'Explora tu departamento'}</h1>
        <p className="max-w-2xl mb-6" style={{ fontSize: '1.0625rem', lineHeight: 1.6, color: '#3A3D4A' }}>
          {en ? 'Choose what to look at and touch a department on the map. Its profile appears on the right.' : 'Elige qué quieres mirar y toca un departamento en el mapa. A la derecha aparece su perfil.'}
        </p>
        <div className="flex flex-wrap gap-2 mb-3" role="tablist" aria-label={en ? 'Subject' : 'Tema'}>
          {THEMES.map(t => (
            <button key={t.key} role="tab" aria-selected={t.key === theme.key} onClick={() => setKey(t.keys.find(k => indicators.some(i => i.key === k)) ?? key)} className="text-[15px] px-4 py-2 rounded-full"
              style={{ background: t.key === theme.key ? INK : 'white', color: t.key === theme.key ? 'white' : INK, border: `1px solid ${t.key === theme.key ? INK : RULE}`, fontWeight: t.key === theme.key ? 700 : 400 }}>
              {en ? t.en : t.es}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label={en ? 'Indicator' : 'Indicador'}>
          {indicators.filter(i => theme.keys.includes(i.key)).map(i => (
            <button key={i.key} onClick={() => setKey(i.key)} className="text-[14px] px-3.5 py-1.5 rounded-full transition-colors"
              style={{ background: i.key === key ? TERRA : 'white', color: i.key === key ? 'white' : INK, border: `1px solid ${i.key === key ? TERRA : RULE}`, fontWeight: i.key === key ? 700 : 400 }}>
              {(en ? i.name.en : i.name.es).split(':')[0]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,380px),minmax(0,1fr),minmax(0,340px)] gap-10 items-start">
          <div>
            <p className="text-[15px] font-semibold mb-2">{en ? ind.name.en : ind.name.es}</p>
            <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? 'Map of Peru by department' : 'Mapa del Perú por departamento'} onPointerLeave={() => setHover(null)}>
              {shapes.map((s, k) => {
                const c = cls(by[s.name]?.values[key]), on = s.name === shown;
                return <motion.path key={s.name} d={s.d} initial={{ opacity: 0 }} animate={{ opacity: 1, fill: c < 0 ? '#D9D5CE' : RAMP[c] }} transition={{ opacity: { delay: k * 0.02 }, fill: { duration: 0.45 } }}
                  stroke={on ? INK : PAPER} strokeWidth={on ? 2.4 : 1} style={{ cursor: 'pointer' }}
                  onPointerEnter={() => setHover(s.name)} onClick={() => setPicked(s.name)} />;
              })}
              <text x={MAP_W - 6} y={MAP_H - 10} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.75" textAnchor="end" style={{ letterSpacing: '0.02em' }}>qhawarina.pe</text>
            </svg>
            <div className="flex items-center gap-1 mt-2 text-[12px]" style={{ color: SOFT }}>
              <span>{fmt(ind, sorted[0])}</span>
              {RAMP.map(c => <span key={c} className="h-2.5 flex-1 rounded-sm" style={{ background: c }} />)}
              <span>{fmt(ind, sorted[sorted.length - 1])}</span>
            </div>
            <p className="text-[12px] mt-1" style={{ color: SOFT }}>{en ? 'Departments in five groups from lowest to highest: the darker, the higher the value.' : 'Departamentos en cinco grupos de menor a mayor: más oscuro, valor más alto.'}</p>
            {hover && by[hover] && <p className="text-[15px] mt-3"><b>{nice(hover)}</b>: {fmt(ind, by[hover].values[key])}</p>}
          </div>

          <div>
            <p className="text-[13px] tracking-[0.14em] uppercase font-bold" style={{ color: SOFT }}>{en ? 'Profile' : 'Perfil'}</p>
            <h2 className="mb-4" style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1.1 }}>{nice(cur.name)}</h2>
            {indicators.filter(i => whole || theme.keys.includes(i.key)).map(i => {
              const v = cur.values[i.key], r = rankOf(i.key, cur.name);
              const pos = v == null || r.max === r.min ? 0 : ((v - r.min) / (r.max - r.min)) * 100;
              return (
                <button key={i.key} onClick={() => setKey(i.key)} className="w-full text-left grid grid-cols-[minmax(0,1fr),86px] gap-x-3 py-2" style={{ borderBottom: `1px solid ${RULE}`, background: i.key === key ? '#FFF6EE' : 'transparent' }}>
                  <span className="text-[15px]" style={{ fontWeight: i.key === key ? 700 : 400 }}>{(en ? i.name.en : i.name.es).split(':')[0]}</span>
                  <span className="text-[16px] font-bold tabular-nums text-right">{fmt(i, v)}</span>
                  <span className="relative h-1.5 rounded-full mt-1.5" style={{ background: RULE }}>
                    {v != null && <span className="absolute top-1/2 w-3 h-3 rounded-full" style={{ left: `${pos}%`, transform: 'translate(-50%,-50%)', background: TERRA, border: `2px solid ${PAPER}`, transition: 'left .5s ease' }} />}
                  </span>
                  <span className="text-[12px] text-right" style={{ color: SOFT }}>{v == null ? '' : en ? `#${r.pos} of ${r.n}` : `puesto ${r.pos} de ${r.n}`}</span>
                </button>
              );
            })}
            <button onClick={() => setWhole(!whole)} className="mt-3 text-[15px] font-semibold underline underline-offset-4" style={{ color: '#A9432B' }}>{whole ? (en ? `Show only ${theme.en.toLowerCase()}` : `Ver solo ${theme.es.toLowerCase()}`) : (en ? `See the whole profile of ${nice(cur.name)}` : `Ver el perfil completo de ${nice(cur.name)}`)}</button>
            <p className="text-[12px] mt-2" style={{ color: SOFT }}>{en ? 'The dot shows the size of the figure between the lowest and the highest department, not a position of well-being. Rank 1 is the highest value.' : 'El punto muestra el tamaño de la cifra entre el departamento más bajo y el más alto, no una posición de bienestar. El puesto 1 es el valor más alto.'}</p>
          </div>

          <div>
            <p className="text-[14px] font-semibold mb-2">{en ? 'All departments' : 'Todos los departamentos'}</p>
            {ranking.map(d => (
              <button key={d.name} onClick={() => setPicked(d.name)} onPointerEnter={() => setHover(d.name)} onPointerLeave={() => setHover(null)}
                className="w-full grid grid-cols-[104px,1fr,64px] items-center gap-2 py-[3px] text-left text-[14px]" style={{ fontWeight: d.name === picked ? 700 : 400 }}>
                <span className="truncate">{nice(d.name)}</span>
                <span className="h-2.5 rounded-r" style={{ width: `${Math.max(((d.values[key] as number) / maxV) * 100, 2)}%`, background: RAMP[cls(d.values[key])], outline: d.name === shown ? `1.5px solid ${INK}` : 'none', transition: 'width .5s ease' }} />
                <span className="tabular-nums text-right">{fmt(ind, d.values[key])}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-[14px] max-w-3xl mt-10" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en
            ? `Sources: INEI, ENAHO ${data.metadata.year} and ENDES, calculated from the microdata by the Observatorio de Datos del Perú. Dengue from CDC-MINSA. Survey figures carry a margin of error that is wide in small departments, so small differences between neighbours in the ranking do not mean much.`
            : `Fuentes: INEI, ENAHO ${data.metadata.year} y ENDES, calculado sobre los microdatos por el Observatorio de Datos del Perú. Dengue del CDC-MINSA. Las cifras de encuesta tienen un margen de error que es amplio en los departamentos pequeños, así que diferencias chicas entre vecinos del ranking no significan mucho.`}
          {' '}<a href="/assets/data/peru_departments.json" download className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
