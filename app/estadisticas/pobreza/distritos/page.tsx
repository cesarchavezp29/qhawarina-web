'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { num } from '../../../lib/fmt';

/* Built by scripts/build_district_poverty.py in the data repository: one row per district.
   u = ubigeo, n = district, p = province, d = department code, r = poverty rate (%), pop = people that year (INEI projection). */
interface Row { u: string; n: string; p: string; d: string; r: number; pop: number | null }
interface Next { metadata: { year: number; base_year: number; inside_95: number; cases: number }; districts: Record<string, [number, number, number]> }
interface Data {
  metadata: { year: number; survey_years: number[]; districts: number; model_error_pp: number };
  departments: { code: string; rate: number }[];
  districts: Row[];
}
type Ring = number[][];
interface Shape { u: string; rings: Ring[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const DEPT: Record<string, string> = {
  '01': 'Amazonas', '02': 'Áncash', '03': 'Apurímac', '04': 'Arequipa', '05': 'Ayacucho', '06': 'Cajamarca',
  '07': 'Callao', '08': 'Cusco', '09': 'Huancavelica', '10': 'Huánuco', '11': 'Ica', '12': 'Junín',
  '13': 'La Libertad', '14': 'Lambayeque', '15': 'Lima', '16': 'Loreto', '17': 'Madre de Dios', '18': 'Moquegua',
  '19': 'Pasco', '20': 'Piura', '21': 'Puno', '22': 'San Martín', '23': 'Tacna', '24': 'Tumbes', '25': 'Ucayali',
};
/* One hue, light to dark: the darker the district, the more poverty. Same cuts for every department. */
const CUTS = [10, 20, 30, 45];
const SHADES = ['#F6E7DD', '#EBC3AD', '#DC9475', '#C65D3E', '#8A3520'];
const shade = (r: number) => SHADES[CUTS.filter(c => r >= c).length];
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function DistritosPage() {
  const en = useLocale() === 'en';
  const [base, setBase] = useState<Data | null>(null);
  const [next, setNext] = useState<Next | null>(null);
  const [now, setNow] = useState(true);                       // level of the current year, or the last measured one
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [dept, setDept] = useState('15');
  const [pick, setPick] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const [dep, setDep] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch('/assets/data/poverty_districts.json').then(r => r.json()).then(setBase).catch(() => setBase(null));
    fetch('/assets/data/poverty_district_nowcast.json').then(r => r.json()).then(setNext).catch(() => setNext(null));
    fetch('/assets/data/poverty_department_nowcast.json').then(r => r.json()).then(j => setDep(Object.fromEntries(j.departments.map((d: any) => [d.code, d.nowcast])))).catch(() => setDep({}));
    /* INEI 2025 district outlines, built by scripts/build_district_shapes.py: u = ubigeo, r = outer rings */
    fetch('/assets/geo/distritos_2025.json').then(r => r.json()).then((g: { u: string; r: Ring[] }[]) => setShapes(g.map(s => ({ u: s.u, rings: s.r })),
    )).catch(() => setShapes([]));
  }, []);

  const ahead = !!base && !!next && next.metadata.year > base.metadata.year && next.metadata.base_year === base.metadata.year;
  const live = ahead && now;
  const data = useMemo<Data | null>(() => !base ? null : !live ? base : {
    ...base,
    departments: base.departments.map(d => ({ ...d, rate: dep[d.code] ?? d.rate })),
    districts: base.districts.map(d => ({ ...d, r: next!.districts[d.u]?.[0] ?? d.r })),
  }, [base, next, dep, live]);
  const byU = useMemo(() => new Map((data?.districts ?? []).map(d => [d.u, d])), [data]);
  const inDept = useMemo(() => (data?.districts ?? []).filter(d => d.d === dept).sort((a, b) => b.r - a.r), [data, dept]);
  const deptRate = data?.departments.find(d => d.code === dept)?.rate;
  const found = useMemo(() => {
    const q = plain(query.trim());
    return q.length < 2 || !data ? [] : data.districts.filter(d => plain(d.n).includes(q)).slice(0, 8);
  }, [query, data]);

  /* Map of the chosen department: plain longitude and latitude, latitude stretched by the cosine of the middle parallel. */
  const map = useMemo(() => {
    const own = shapes.filter(s => s.u.slice(0, 2) === dept);
    if (!own.length) return null;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    own.forEach(s => s.rings.forEach(r => r.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })));
    const k = Math.cos(((y0 + y1) / 2) * Math.PI / 180);
    const W = 560, H = Math.min(640, Math.max(300, (W * (y1 - y0)) / ((x1 - x0) * k)));
    const sc = Math.min(W / ((x1 - x0) * k), H / (y1 - y0));
    const ox = (W - (x1 - x0) * k * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
    const paths = own.map(s => ({
      u: s.u,
      d: s.rings.map(r => r.map(([x, y], i) => `${i ? 'L' : 'M'}${(ox + (x - x0) * k * sc).toFixed(1)},${(oy + (y1 - y) * sc).toFixed(1)}`).join('') + 'Z').join(''),
    }));
    return { W, H, paths };
  }, [shapes, dept]);

  if (!data) return <div className="min-h-[60vh]" style={{ background: '#FAF8F4' }} />;
  const n = (v: number) => num(en, v, 1);
  const err = data.metadata.model_error_pp;
  const shown = byU.get(hover ?? pick ?? '') ?? null;
  const chosen = byU.get(pick ?? '') ?? null;
  const top = inDept[0], low = inDept[inDept.length - 1];
  const list = all ? inDept : inDept.slice(0, 15);
  const max = Math.max(...inDept.map(d => d.r), 1);
  const choose = (d: Row) => { setDept(d.d); setPick(d.u); setQuery(''); setAll(false); };
  const rangeOf = (d: Row) => { const x = live ? next!.districts[d.u] : null; const [a, b] = x ? [x[1], x[2]] : [Math.max(0, d.r - err), Math.min(100, d.r + err)]; return en ? `${n(a)}% and ${n(b)}%` : `${n(a)}% y ${n(b)}%`; };
  const year = live ? next!.metadata.year : data.metadata.year;

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href="/estadisticas/pobreza" className="hover:underline">{en ? 'Poverty' : 'Pobreza'}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? `Poverty by district, ${year}` : `Pobreza por distrito, ${year}`}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'How much poverty is there in your district?' : '¿Cuánta pobreza hay en tu distrito?'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? `Qhawarina's estimate for ${num(en, data.metadata.districts, 0)} districts. It is not an official figure: the household survey does not reach every district, so each number is approximate.`
            : `Estimación de Qhawarina para ${num(en, data.metadata.districts, 0)} distritos. No es una cifra oficial: la encuesta de hogares no llega a todos los distritos, así que cada número es aproximado.`}
        </p>

        {ahead && (
          <div className="flex flex-wrap items-center gap-2 mb-5" role="group" aria-label={en ? 'Year' : 'Año'}>
            {[true, false].map(v => (
              <button key={String(v)} onClick={() => setNow(v)} aria-pressed={now === v} className="text-[15px] px-4 py-2 rounded-full"
                style={{ background: now === v ? INK : 'white', color: now === v ? 'white' : INK, border: `1px solid ${now === v ? INK : RULE}`, fontWeight: now === v ? 700 : 400 }}>
                {v ? (en ? `Estimate for ${next!.metadata.year}` : `Estimación para ${next!.metadata.year}`) : base!.metadata.year}
              </button>
            ))}
          </div>
        )}
        <div className="relative max-w-xl mb-8">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder={en ? 'Type the name of a district' : 'Escribe el nombre de un distrito'}
            aria-label={en ? 'Search a district' : 'Buscar un distrito'}
            className="w-full text-[17px] px-4 py-3 rounded-lg outline-none" style={{ background: 'white', border: `1.5px solid ${INK}` }} />
          {found.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 rounded-lg overflow-hidden z-20" style={{ background: 'white', border: `1px solid ${RULE}`, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}>
              {found.map(d => (
                <button key={d.u} onClick={() => choose(d)} className="w-full text-left px-4 py-2.5 text-[15px] hover:bg-[#FAF8F4] flex justify-between gap-3">
                  <span><b>{d.n}</b> <span style={{ color: SOFT }}>{d.p}, {DEPT[d.d]}</span></span>
                  <span className="tabular-nums font-bold">{n(d.r)}%</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {chosen && (
          <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] gap-x-8 gap-y-2 items-end pt-4 mb-10" style={{ borderTop: `3px solid ${TERRA}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3.4rem', lineHeight: 1, color: TERRA }}>{n(chosen.r)}%</p>
            <div>
              <p className="text-[19px] font-bold">{chosen.n}<span className="font-normal" style={{ color: SOFT }}> · {chosen.p}, {DEPT[chosen.d]}</span></p>
              <p className="text-[15px] mt-1" style={{ color: '#3A3D4A' }}>
                {en ? `About ${Math.round(chosen.r)} of every 100 people are poor. It could be between ${rangeOf(chosen)}.` : `Alrededor de ${Math.round(chosen.r)} de cada 100 personas son pobres. Podría estar entre ${rangeOf(chosen)}.`}
                {deptRate != null && (en ? ` In ${DEPT[chosen.d]} as a whole: ${n(deptRate)}%.` : ` En todo ${DEPT[chosen.d]}: ${n(deptRate)}%.`)}
              </p>
            </div>
          </div>
        )}

        <section className="mb-12">
          <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Choose a department' : 'Elige un departamento'}</h2>
          <div className="flex flex-wrap gap-2 mb-6">
            {Object.entries(DEPT).sort((a, b) => a[1].localeCompare(b[1], 'es')).map(([code, name]) => (
              <button key={code} onClick={() => { setDept(code); setPick(null); setAll(false); }} aria-pressed={dept === code} className="text-[14px] px-3 py-1.5 rounded-full"
                style={{ background: dept === code ? TERRA : 'white', color: dept === code ? 'white' : INK, border: `1px solid ${dept === code ? TERRA : RULE}`, fontWeight: dept === code ? 700 : 400 }}>
                {name}
              </button>
            ))}
          </div>
          {top && low && (
            <p className="text-[17px] mb-5 max-w-3xl" style={{ lineHeight: 1.55 }}>
              {en
                ? <>In {DEPT[dept]}, poverty goes from <b>{n(low.r)}%</b> in {low.n} to <b>{n(top.r)}%</b> in {top.n}.{deptRate != null && <> The department as a whole: <b>{n(deptRate)}%</b>, {live ? 'estimated' : 'measured by the survey'}.</>}</>
                : <>En {DEPT[dept]}, la pobreza va de <b>{n(low.r)}%</b> en {low.n} a <b>{n(top.r)}%</b> en {top.n}.{deptRate != null && <> Todo el departamento: <b>{n(deptRate)}%</b>, {live ? 'estimado' : 'medido por la encuesta'}.</>}</>}
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,560px),1fr] gap-10">
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
                <span className="text-[14px]" style={{ color: SOFT, minHeight: 21 }}>
                  {shown && shown.d === dept ? <><b style={{ color: INK }}>{shown.n}</b> · {n(shown.r)}%</> : (en ? 'Move over the map or tap a district' : 'Pasa por el mapa o toca un distrito')}
                </span>
              </div>
              {map ? (
                <svg viewBox={`0 0 ${map.W} ${map.H}`} className="w-full h-auto" role="img" aria-label={en ? `Map of poverty by district in ${DEPT[dept]}` : `Mapa de pobreza por distrito en ${DEPT[dept]}`}
                  onMouseLeave={() => setHover(null)}>
                  {map.paths.map(p => {
                    const d = byU.get(p.u);
                    const on = p.u === pick || p.u === hover;
                    return <path key={p.u} d={p.d} fill={d ? shade(d.r) : '#EFECE6'} stroke={on ? INK : '#FAF8F4'} strokeWidth={on ? 2 : 0.7} style={{ cursor: d ? 'pointer' : 'default' }}
                      onMouseEnter={() => d && setHover(p.u)} onClick={() => d && setPick(p.u)} />;
                  })}
                  {map.paths.filter(p => p.u === pick || p.u === hover).map(p => <path key={`o-${p.u}`} d={p.d} fill="none" stroke={INK} strokeWidth="2" pointerEvents="none" />)}
                </svg>
              ) : <div className="h-[360px] flex items-center justify-center text-[15px]" style={{ color: SOFT }}>{en ? 'Loading the map' : 'Cargando el mapa'}</div>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[13px]" style={{ color: SOFT }}>
                {SHADES.map((c, i) => (
                  <span key={c} className="flex items-center gap-1.5">
                    <span className="inline-block w-4 h-4 rounded-sm" style={{ background: c, border: `1px solid ${RULE}` }} />
                    {i === 0 ? (en ? `under ${CUTS[0]}%` : `menos de ${CUTS[0]}%`) : i === SHADES.length - 1 ? (en ? `${CUTS[i - 1]}% or more` : `${CUTS[i - 1]}% o más`) : `${CUTS[i - 1]} ${en ? 'to' : 'a'} ${CUTS[i]}%`}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-[16px] font-bold mb-3">{all ? (en ? `All districts of ${DEPT[dept]}` : `Todos los distritos de ${DEPT[dept]}`) : (en ? `The 15 districts with most poverty in ${DEPT[dept]}` : `Los 15 distritos con más pobreza de ${DEPT[dept]}`)}</h3>
              <div style={all ? { maxHeight: 560, overflowY: 'auto', paddingRight: 8 } : undefined}>
                {list.map(d => (
                  <button key={d.u} onClick={() => setPick(d.u)} onMouseEnter={() => setHover(d.u)} onMouseLeave={() => setHover(null)}
                    className="w-full grid grid-cols-[minmax(0,150px),1fr] items-center gap-3 py-1 text-left" style={{ background: d.u === pick ? '#F3EEE6' : 'transparent' }}>
                    <span className="text-[14px] truncate" title={`${d.n}, ${d.p}`}>{d.n}</span>
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 rounded-r" style={{ width: `${(d.r / max) * 78}%`, minWidth: 2, background: shade(d.r), border: `1px solid ${d.r < CUTS[1] ? '#DFC9BB' : 'transparent'}` }} />
                      <span className="text-[14px] tabular-nums font-bold">{n(d.r)}%</span>
                    </span>
                  </button>
                ))}
              </div>
              {inDept.length > 15 && (
                <button onClick={() => setAll(!all)} className="mt-3 text-[15px] font-semibold underline underline-offset-4" style={{ color: LINK }}>
                  {all ? (en ? 'Show only the first 15' : 'Ver solo los primeros 15') : (en ? `See all ${inDept.length} districts` : `Ver los ${inDept.length} distritos`)}
                </button>
              )}
            </div>
          </div>
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en
            ? `How it is made: the INEI district poverty map is brought up to date with the households interviewed in the National Household Survey (ENAHO) from ${data.metadata.survey_years[0]} to ${data.metadata.year}, and adjusted so that the districts of each department add up to the poverty the survey measured there in ${data.metadata.year}. Against the districts the survey does measure, the estimate is off by about ${n(err)} points. `
            : `Cómo se hace: el mapa de pobreza distrital del INEI se pone al día con los hogares entrevistados en la Encuesta Nacional de Hogares (ENAHO) de ${data.metadata.survey_years[0]} a ${data.metadata.year}, y se ajusta para que los distritos de cada departamento sumen la pobreza que la encuesta midió allí en ${data.metadata.year}. Frente a los distritos que la encuesta sí mide, la estimación se equivoca en alrededor de ${n(err)} puntos. `}
{ahead && (en
            ? `The estimate for ${next!.metadata.year} moves that map to the level expected in each department, so the order of the districts inside a department does not change. In tests with past years, ${next!.metadata.inside_95}% of ${num(en, next!.metadata.cases, 0)} survey figures fell where expected, allowing for the survey’s own chance. `
            : `La estimación para ${next!.metadata.year} lleva ese mapa al nivel esperado en cada departamento, así que el orden de los distritos dentro de un departamento no cambia. En las pruebas con años pasados, ${next!.metadata.inside_95}% de ${num(en, next!.metadata.cases, 0)} cifras de la encuesta cayeron dentro de lo previsto, contando el azar de la propia encuesta. `)}
          <a href="/assets/data/poverty_districts.csv" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download all districts' : 'Descargar todos los distritos'}</a>
        </p>
      </div>
    </div>
  );
}
