'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { num } from '../../lib/fmt';

/* Data: scripts/build_minimum_wage.py in the data repository.
   research = estimates of the study "Missing Mass and Minimum Wages" (frozen copy, changes only with a new version).
   today    = descriptive counts from the latest ENAHO year, recomputed when a new year arrives.
   The page describes wage distributions. It makes no statement about jobs created or lost. */
interface Est { below: number; above: number; below_ci: [number, number]; above_ci: [number, number] }
interface Ev { id: string; year: number; old: number; new: number; pre: number; post: number; zone_below: [number, number]; zone_above: [number, number];
  est: Record<'static' | 'trend' | 'factor', Est>; bins: { edges: number[]; width: number; pre: number[]; post: number[] } }
interface Block { workers: number; n: number; below: number; at: number; median: number; floor_over_median: number; between: number[] }
interface Dep extends Block { name: string; formal_share: number; below_margin: number }
interface Quarter { quarter: string; post: boolean; above: number; above_ci: [number, number] }
interface Data {
  metadata: { survey_year: number; floor: number; floor_since: string; announced: { floor: number; when: string; when_en: string } };
  floors: { floor: number; since: string }[];
  today: { steps: number[]; groups: Record<GroupKey, Block>; departments: Dep[]; below_informal_share: number; informal_share: number; weekly4: { below: number; between: number[] } };
  research: { events: Ev[]; quarters_2025: Quarter[] };
}
type Tab = 'aumentos' | 'salarios' | 'explorar';
type GroupKey = 'all' | 'formal' | 'informal' | 'private_ft';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B', GREY = '#A8A399';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TABS: { key: Tab; es: string; en: string }[] = [
  { key: 'aumentos', es: 'Qué pasó cuando subió', en: 'What happened when it rose' },
  { key: 'salarios', es: 'Cuánto ganan los trabajadores', en: 'What workers earn' },
  { key: 'explorar', es: 'Explora otro monto', en: 'Explore another amount' },
];
const GROUPS: { key: GroupKey; es: string; en: string }[] = [
  { key: 'all', es: 'Todos los asalariados', en: 'All employees' },
  { key: 'formal', es: 'Formales', en: 'Formal' },
  { key: 'informal', es: 'Informales', en: 'Informal' },
  { key: 'private_ft', es: 'Sector privado, tiempo completo', en: 'Private sector, full time' },
];
const SHADES = ['#F6E7DD', '#EBC3AD', '#DC9475', '#C65D3E', '#8A3520'];
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W, py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const NICE: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();

export default function SalarioMinimoView({ data, en }: { data: Data; en: boolean }) {
  const { metadata: M, today: T, research: R } = data;
  const [tab, setTab] = useState<Tab>('aumentos');
  /* each compartment has its own address (#aumentos, #salarios, #explorar), also when the hash changes on the open page */
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1) as Tab; if (TABS.some(t => t.key === h)) setTab(h); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (t: Tab) => { setTab(t); window.history.replaceState(null, '', `#${t}`); };

  const soles = (v: number) => `S/ ${num(en, v, 0)}`;
  const pts = (v: number) => `${v < 0 ? '−' : '+'}${num(en, Math.abs(v), 1)}`;
  const people = (v: number) => v >= 1e6 ? `${num(en, v / 1e6, 2)} ${en ? 'million' : 'millones'}` : num(en, Math.round(v / 1000) * 1000, 0);
  const month = (ym: string) => `${(en ? MON : MES)[Number(ym.slice(5)) - 1]}${en ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });

  /* ── 1. the four increases ── */
  const [evId, setEvId] = useState('D');
  const [hb, setHb] = useState<number | null>(null);
  const ev = R.events.find(e => e.id === evId)!;
  const st = ev.est.static, tr = ev.est.trend;
  const HW = 820, HH = 300, HL = 8, HR = 8, HT = 26, HB = 34;
  const hmax = Math.max(...ev.bins.pre, ...ev.bins.post);
  const bw = (HW - HL - HR) / ev.bins.edges.length;
  const hy = (v: number) => HH - HB - (v / hmax) * (HH - HT - HB);
  const floorX = HL + ((ev.new - ev.bins.edges[0]) / ev.bins.width) * bw;
  const zeroIn = (ci: [number, number]) => ci[0] <= 0 && ci[1] >= 0;
  const qs = R.quarters_2025;
  const qmax = Math.max(...qs.map(q => Math.abs(q.above_ci[1])), ...qs.map(q => Math.abs(q.above_ci[0])));
  const qLabel = (q: string) => `${en ? 'Q' : 'T'}${Math.floor((Number(q.slice(5)) - 1) / 3) + 1} ${q.slice(0, 4)}`;

  /* ── 2. what workers earn ── */
  const [grp, setGrp] = useState<GroupKey>('all');
  const [ind, setInd] = useState<'below' | 'floor_over_median'>('below');
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [picked, setPicked] = useState('LIMA');
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => setShapes(fc.features.map((ft: any) => {
      const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
      return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
    }))).catch(() => setShapes([]));
  }, []);
  const G = T.groups[grp];
  const byDep = useMemo(() => Object.fromEntries(T.departments.map(d => [d.name, d])), [T]);
  const depOrder = useMemo(() => [...T.departments].sort((a, b) => b[ind] - a[ind]), [T, ind]);
  const cuts = ind === 'below' ? [25, 35, 45, 55] : [70, 85, 100, 110];
  const shade = (v: number) => SHADES[cuts.filter(c => v >= c).length];
  const depMax = Math.max(...T.departments.map(d => d[ind]));
  const shownDep = byDep[hover ?? picked];
  const curDep = byDep[picked];

  /* ── 3. another amount ── */
  const [k, setK] = useState(Math.max(0, T.steps.indexOf(M.announced.floor)));
  const x = T.steps[k];
  const betweenMax = Math.max(...GROUPS.map(g => T.groups[g.key].between[k]), 1);
  const belowNow = Math.round(T.groups.all.workers * T.groups.all.below / 100);
  const depBetween = useMemo(() => [...T.departments].map(d => ({ name: d.name, v: d.between[k], share: 100 * d.between[k] / d.workers })).sort((a, b) => b.share - a.share), [T, k]);
  const depBmax = Math.max(...depBetween.map(d => d.share), 0.1);

  const FW = 520, FH = 150;
  const fy0 = 700, fy1 = 1350;
  const t0 = 2012.0, t1 = 2027.5;
  const ft = (ym: string) => Number(ym.slice(0, 4)) + (Number(ym.slice(5)) - 1) / 12;
  const fx = (t: number) => 6 + ((t - t0) / (t1 - t0)) * (FW - 60);
  const fyy = (v: number) => FH - 24 - ((v - fy0) / (fy1 - fy0)) * (FH - 46);
  const stepPath = data.floors.map((f, i) => `${i ? `H${fx(ft(f.since)).toFixed(1)}V` : `M${fx(Math.max(ft(f.since), t0)).toFixed(1)},`}${fyy(f.floor).toFixed(1)}`).join('') + `H${fx(2027.0).toFixed(1)}`;

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas/empleo" className="hover:underline">{en ? 'Employment and wages' : 'Empleo y salarios'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'The minimum wage in Peru' : 'El salario mínimo en el Perú'}</p>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr,minmax(0,520px)] gap-8 items-end mb-8">
          <div>
            <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
              {en ? `The minimum wage is ${soles(M.floor)} a month` : `El salario mínimo es de ${soles(M.floor)} al mes`}
            </h1>
            <p className="text-[17px]" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? `In force since ${month(M.floor_since)}. A further rise to ${soles(M.announced.floor)} is announced for the ${M.announced.when_en}; it still needs a decree.`
                : `Rige desde ${month(M.floor_since)}. Está anunciado otro aumento a ${soles(M.announced.floor)} para el ${M.announced.when}; todavía falta el decreto.`}
            </p>
          </div>
          <svg viewBox={`0 0 ${FW} ${FH}`} className="w-full h-auto" role="img" aria-label={en ? 'Minimum wage since 2012' : 'Salario mínimo desde 2012'}>
            <text x={6} y={12} fontSize="12" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
            <path d={stepPath} fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            {data.floors.map((f, i) => (
              <g key={f.floor}>
                <circle cx={fx(Math.max(ft(f.since), t0))} cy={fyy(f.floor)} r="3.5" fill={i === data.floors.length - 1 ? TERRA : INK} />
                <text x={fx(Math.max(ft(f.since), t0)) + (i === 0 ? 2 : -4)} y={fyy(f.floor) - 8} fontSize="12.5" fontWeight="700" fill={i === data.floors.length - 1 ? TERRA : INK} textAnchor={i === 0 ? 'start' : 'end'}>{num(en, f.floor, 0)}</text>
                <text x={fx(Math.max(ft(f.since), t0))} y={FH - 6} fontSize="11.5" fill={SOFT} textAnchor="middle">{f.since.slice(0, 4)}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className="flex flex-wrap gap-2 mb-9" role="tablist">
          {TABS.map(t => <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => go(t.key)} className="text-[15px] px-4 py-2 rounded-full" style={chip(tab === t.key)}>{en ? t.en : t.es}</button>)}
        </div>

        {tab === 'aumentos' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'After each rise, fewer wages just below the new minimum and more just above it' : 'Después de cada aumento, menos salarios justo debajo del nuevo mínimo y más justo encima'}</h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? 'The four rises studied: 2016, 2018, 2022 and 2025. The comparison is between the wages of formal employees before and after. It does not follow the same people, and it does not measure jobs created or lost.' : 'Los cuatro aumentos estudiados: 2016, 2018, 2022 y 2025. Se comparan los salarios de los asalariados formales antes y después. No se sigue a las mismas personas, ni se miden empleos creados o perdidos.'}
            </p>
            <div className="flex flex-wrap gap-2 mb-6" role="group">
              {R.events.map(e => <button key={e.id} onClick={() => { setEvId(e.id); setHb(null); }} aria-pressed={evId === e.id} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(evId === e.id)}>{e.year}: {soles(e.old)} → {soles(e.new)}</button>)}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-4">
              <div className="pt-4" style={{ borderTop: `3px solid ${TEAL}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1, color: TEAL }}>{pts(st.below)} <span className="text-[1.1rem]">{en ? 'points' : 'puntos'}</span></p>
                <p className="text-[16px] mt-2">{en ? `Share of formal employees earning from ${soles(ev.zone_below[0])} to under ${soles(ev.new)}.` : `Proporción de asalariados formales que ganaba entre ${soles(ev.zone_below[0])} y menos de ${soles(ev.new)}.`}</p>
              </div>
              <div className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1, color: TERRA }}>{pts(st.above)} <span className="text-[1.1rem]">{en ? 'points' : 'puntos'}</span></p>
                <p className="text-[16px] mt-2">{en ? `Share earning from ${soles(ev.new)} to under ${soles(ev.zone_above[1])}.` : `Proporción que ganaba entre ${soles(ev.new)} y menos de ${soles(ev.zone_above[1])}.`}</p>
              </div>
            </div>
            <p className="text-[15px] mb-8 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
              {en
                ? `Compared with the distribution of ${ev.pre}. If the comparison is instead with what the trend of earlier years would have given, the changes are ${pts(tr.below)} and ${pts(tr.above)} points.`
                : `Frente a la distribución de ${ev.pre}. Si en cambio se compara con lo que habría dado la tendencia de los años anteriores, los cambios son ${pts(tr.below)} y ${pts(tr.above)} puntos.`}
              {zeroIn(tr.above_ci) && (en ? ' With that second comparison the rise above the minimum cannot be told apart from zero.' : ' Con esa segunda comparación, el aumento encima del mínimo no se distingue de cero.')}
            </p>

            <h3 className="text-[16px] font-bold mb-1">{en ? `Formal employees by monthly wage, ${ev.pre} and ${ev.post}` : `Asalariados formales según su salario mensual, ${ev.pre} y ${ev.post}`}</h3>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-1 text-[14px]">
              <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: GREY }} />{ev.pre} ({en ? 'before' : 'antes'})</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TERRA }} />{ev.post} ({en ? 'after' : 'después'})</span>
              <span style={{ color: SOFT, minHeight: 21 }}>{hb != null
                ? <><b style={{ color: INK }}>{soles(ev.bins.edges[hb])} {en ? 'to under' : 'a menos de'} {soles(ev.bins.edges[hb] + ev.bins.width)}</b>: {num(en, ev.bins.pre[hb], 1)}% → {num(en, ev.bins.post[hb], 1)}%</>
                : (en ? 'Move over the bars' : 'Pasa por las barras')}</span>
            </div>
            <svg viewBox={`0 0 ${HW} ${HH}`} className="w-full h-auto" style={{ maxWidth: HW }} role="img" aria-label={en ? 'Wage distribution before and after the rise' : 'Distribución de salarios antes y después del aumento'}
              onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.floor((((e.clientX - r.left) / r.width) * HW - HL) / bw); setHb(i >= 0 && i < ev.bins.edges.length ? i : null); }} onMouseLeave={() => setHb(null)}>
              <text x={HL} y={14} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
              <line x1={HL} x2={HW - HR} y1={HH - HB} y2={HH - HB} stroke={INK} strokeOpacity="0.45" />
              {ev.bins.edges.map((e0, i) => (
                <g key={e0} opacity={hb == null || hb === i ? 1 : 0.5}>
                  <rect x={HL + i * bw + 1} width={bw / 2 - 1.5} y={hy(ev.bins.pre[i])} height={HH - HB - hy(ev.bins.pre[i])} fill={GREY} />
                  <rect x={HL + i * bw + bw / 2} width={bw / 2 - 1.5} y={hy(ev.bins.post[i])} height={HH - HB - hy(ev.bins.post[i])} fill={TERRA} />
                </g>
              ))}
              <line x1={floorX} x2={floorX} y1={HT - 6} y2={HH - HB} stroke={INK} strokeDasharray="4 3" />
              <text x={floorX + 5} y={HT + 4} fontSize="12.5" fontWeight="700" fill={INK}>{en ? 'New minimum' : 'Nuevo mínimo'}: {soles(ev.new)}</text>
              {ev.bins.edges.filter((_, i) => i % 4 === 0).map(e0 => <text key={`t${e0}`} x={HL + ((e0 - ev.bins.edges[0]) / ev.bins.width) * bw} y={HH - 12} fontSize="12" fill={SOFT}>{num(en, e0, 0)}</text>)}
            </svg>
            <p className="text-[13px] mt-1 mb-10" style={{ color: SOFT }}>{en ? `Per cent of formal employees in each S/ ${ev.bins.width} band of monthly wage.` : `Porcentaje de asalariados formales en cada tramo de S/ ${ev.bins.width} de salario mensual.`}</p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div>
                <h3 className="text-[16px] font-bold mb-2">{en ? 'The four rises side by side' : 'Los cuatro aumentos, lado a lado'}</h3>
                {R.events.map(e => (
                  <button key={e.id} onClick={() => setEvId(e.id)} className="w-full grid grid-cols-[52px,1fr] items-center gap-3 py-2 text-left" style={{ borderTop: `1px solid ${RULE}`, background: e.id === evId ? '#F3EEE6' : 'transparent' }}>
                    <span className="text-[15px] font-bold">{e.year}</span>
                    <span>
                      <span className="flex items-center gap-2"><span className="h-3.5 rounded-r" style={{ width: `${(Math.abs(e.est.static.below) / 15) * 70}%`, background: TEAL }} /><span className="text-[14px] tabular-nums font-bold">{pts(e.est.static.below)}</span><span className="text-[13px]" style={{ color: SOFT }}>{en ? 'just below' : 'justo debajo'}</span></span>
                      <span className="flex items-center gap-2 mt-1"><span className="h-3.5 rounded-r" style={{ width: `${(Math.abs(e.est.static.above) / 15) * 70}%`, background: TERRA }} /><span className="text-[14px] tabular-nums font-bold">{pts(e.est.static.above)}</span><span className="text-[13px]" style={{ color: SOFT }}>{en ? 'just above' : 'justo encima'}</span></span>
                    </span>
                  </button>
                ))}
                <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Change in the share of formal employees, in points. Not jobs.' : 'Cambio en la proporción de asalariados formales, en puntos. No son empleos.'}</p>
              </div>
              <div>
                <h3 className="text-[16px] font-bold mb-2">{en ? 'The 2025 rise showed from the first quarter' : 'El aumento de 2025 se notó desde el primer trimestre'}</h3>
                <svg viewBox="0 0 520 230" className="w-full h-auto" role="img" aria-label={en ? 'Quarterly change above the new minimum around the 2025 rise' : 'Cambio trimestral encima del nuevo mínimo alrededor del aumento de 2025'}>
                  <line x1={8} x2={512} y1={120} y2={120} stroke={INK} strokeOpacity="0.45" />
                  {qs.map((q, i) => {
                    const w = 504 / qs.length, cx = 8 + i * w + w / 2, sc = 95 / qmax;
                    return (
                      <g key={q.quarter}>
                        <rect x={cx - w * 0.3} width={w * 0.6} y={q.above >= 0 ? 120 - q.above * sc : 120} height={Math.max(Math.abs(q.above) * sc, 1)} fill={q.post ? TERRA : GREY} />
                        <line x1={cx} x2={cx} y1={120 - q.above_ci[1] * sc} y2={120 - q.above_ci[0] * sc} stroke={INK} strokeWidth="1.2" />
                        <text x={cx} y={q.above >= 0 ? 120 - q.above_ci[1] * sc - 5 : 120 - q.above_ci[0] * sc + 14} fontSize="11.5" fontWeight="700" fill={INK} textAnchor="middle">{pts(q.above)}</text>
                        {i % 2 === 0 && <text x={cx} y={224} fontSize="11" fill={SOFT} textAnchor="middle">{qLabel(q.quarter)}</text>}
                      </g>
                    );
                  })}
                </svg>
                <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? `Change, against the same quarter a year earlier, in the share of employees earning from ${soles(1130)} to under ${soles(1380)}. Grey: before the rise of January 2025. The thin line is the margin of error. Quarterly employment survey (EPEN).` : `Cambio, frente al mismo trimestre un año antes, en la proporción de asalariados que gana entre ${soles(1130)} y menos de ${soles(1380)}. Gris: antes del aumento de enero de 2025. La línea fina es el margen de error. Encuesta trimestral de empleo (EPEN).`}</p>
              </div>
            </div>
          </section>
        )}

        {tab === 'salarios' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>
              {en ? `In ${M.survey_year}, ${num(en, T.groups.all.below, 0)} of every 100 employees earned less than ${soles(M.floor)}` : `En ${M.survey_year}, ${num(en, T.groups.all.below, 0)} de cada 100 asalariados ganaban menos de ${soles(M.floor)}`}
            </h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? `${num(en, T.below_informal_share, 0)} of every 100 of them were informal. The figures come from the ${M.survey_year} household survey, before the rise of ${month(M.floor_since)}: they say what people earned then, not what they earn now. Earning less than the minimum is not the same as an employer breaking the rule: it includes part-time work and errors in what people report.`
                : `${num(en, T.below_informal_share, 0)} de cada 100 de ellos eran informales. Las cifras son de la encuesta de hogares de ${M.survey_year}, anterior al aumento de ${month(M.floor_since)}: dicen cuánto se ganaba entonces, no cuánto se gana hoy. Ganar menos que el mínimo no equivale a que el empleador incumpla: incluye trabajo a tiempo parcial y errores en lo que la gente declara.`}
            </p>
            <div className="flex flex-wrap gap-2 mb-5" role="group">
              {GROUPS.map(g => <button key={g.key} onClick={() => setGrp(g.key)} aria-pressed={grp === g.key} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(grp === g.key)}>{en ? g.en : g.es}</button>)}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
              {[
                { v: `${num(en, G.below, 1)}%`, es: `ganaba menos de ${soles(M.floor)} al mes`, en: `earned less than ${soles(M.floor)} a month` },
                { v: soles(G.median), es: 'salario típico: la mitad gana menos y la mitad gana más', en: 'typical wage: half earn less and half earn more' },
                { v: `${num(en, G.floor_over_median, 0)}%`, es: 'lo que representa el mínimo frente al salario típico', en: 'the minimum as a share of the typical wage' },
              ].map(c => (
                <div key={c.es} className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
                  <p style={{ fontFamily: SERIF, fontSize: '2.6rem', lineHeight: 1 }}>{c.v}</p>
                  <p className="text-[15px] mt-2">{en ? c.en : c.es}</p>
                </div>
              ))}
            </div>
            <p className="text-[14px] mb-8" style={{ color: SOFT }}>{en ? `${people(G.workers)} employees in this group. Pay converted to a month, main job.` : `${people(G.workers)} asalariados en este grupo. Pago llevado a un mes, ocupación principal.`}</p>

            <div className="mb-10 max-w-3xl">
              <h3 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.5rem' }}>{en ? `Eight of every ten who earned less than ${soles(M.floor)} were informal` : `Ocho de cada diez que ganaban menos de ${soles(M.floor)} eran informales`}</h3>
              {[
                { es: `Entre quienes ganaban menos de ${soles(M.floor)}`, en: `Among those earning less than ${soles(M.floor)}`, inf: T.below_informal_share },
                { es: 'Entre todos los asalariados', en: 'Among all employees', inf: T.informal_share },
              ].map(r => (
                <div key={r.es} className="mb-3">
                  <p className="text-[15px] mb-1">{en ? r.en : r.es}</p>
                  <div className="flex h-7 rounded overflow-hidden text-[13px] font-bold text-white">
                    <span className="flex items-center pl-2" style={{ width: `${r.inf}%`, background: TERRA }}>{num(en, r.inf, 0)}% {en ? 'informal' : 'informales'}</span>
                    <span className="flex items-center pl-2" style={{ width: `${100 - r.inf}%`, background: INK }}>{num(en, 100 - r.inf, 0)}% {en ? 'formal' : 'formales'}</span>
                  </div>
                </div>
              ))}
              <p className="text-[15px] mt-3" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
                {en
                  ? `Looked at the other way: ${num(en, T.groups.informal.below, 0)} of every 100 informal employees earned less than ${soles(M.floor)}, against ${num(en, T.groups.formal.below, 0)} of every 100 formal ones. Formal here means the workplace pays the worker's health insurance.`
                  : `Visto al revés: ${num(en, T.groups.informal.below, 0)} de cada 100 asalariados informales ganaban menos de ${soles(M.floor)}, frente a ${num(en, T.groups.formal.below, 0)} de cada 100 formales. Formal quiere decir aquí que el centro de trabajo paga el seguro de salud del trabajador.`}
              </p>
            </div>

            <h3 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.5rem' }}>{en ? 'Department by department' : 'Departamento por departamento'}</h3>
            <div className="flex flex-wrap gap-2 mb-4" role="group">
              <button onClick={() => setInd('below')} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(ind === 'below')}>{en ? `Earn less than ${soles(M.floor)}` : `Ganan menos de ${soles(M.floor)}`}</button>
              <button onClick={() => setInd('floor_over_median')} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(ind === 'floor_over_median')}>{en ? 'Minimum against the typical wage' : 'El mínimo frente al salario típico'}</button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px),1fr] gap-10">
              <div>
                <div className="flex items-baseline justify-between mb-1">
                  <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
                  <span className="text-[14px]" style={{ color: SOFT }}>{shownDep && <><b style={{ color: INK }}>{nice(shownDep.name)}</b> · {num(en, shownDep[ind], 0)}%</>}</span>
                </div>
                <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? 'Map by department' : 'Mapa por departamento'} onMouseLeave={() => setHover(null)}>
                  {shapes.map(s => {
                    const d = byDep[s.name];
                    return <path key={s.name} d={s.d} fill={d ? shade(d[ind]) : '#EFECE6'} stroke="#FAF8F4" strokeWidth="1" style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(s.name)} onClick={() => d && setPicked(s.name)} />;
                  })}
                  {shapes.filter(s => s.name === picked || s.name === hover).map(s => <path key={`o-${s.name}`} d={s.d} fill="none" stroke={INK} strokeWidth="2" pointerEvents="none" />)}
                </svg>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[13px]" style={{ color: SOFT }}>
                  {SHADES.map((c, i) => <span key={c} className="flex items-center gap-1.5"><span className="inline-block w-4 h-4 rounded-sm" style={{ background: c, border: `1px solid ${RULE}` }} />{i === 0 ? (en ? `under ${cuts[0]}%` : `menos de ${cuts[0]}%`) : i === 4 ? (en ? `${cuts[3]}% or more` : `${cuts[3]}% o más`) : `${cuts[i - 1]} ${en ? 'to' : 'a'} ${cuts[i]}%`}</span>)}
                </div>
              </div>
              <div>
                {curDep && (
                  <p className="text-[16px] mb-4" style={{ lineHeight: 1.55 }}>
                    {en
                      ? <><b>{nice(curDep.name)}</b>: {num(en, curDep.below, 0)} of every 100 employees earned less than {soles(M.floor)}, give or take {num(en, curDep.below_margin, 0)} because the survey interviewed {num(en, curDep.n, 0)} employees there. The typical wage was {soles(curDep.median)}, so the minimum is {num(en, curDep.floor_over_median, 0)}% of it. {num(en, curDep.formal_share, 0)} of every 100 employees were formal.</>
                      : <><b>{nice(curDep.name)}</b>: {num(en, curDep.below, 0)} de cada 100 asalariados ganaban menos de {soles(M.floor)}, con un margen de {num(en, curDep.below_margin, 0)} hacia arriba o hacia abajo porque la encuesta entrevistó allí a {num(en, curDep.n, 0)} asalariados. El salario típico era de {soles(curDep.median)}, así que el mínimo equivale al {num(en, curDep.floor_over_median, 0)}% de ese salario. {num(en, curDep.formal_share, 0)} de cada 100 asalariados eran formales.</>}
                  </p>
                )}
                {depOrder.map(d => (
                  <button key={d.name} onClick={() => setPicked(d.name)} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)} className="w-full grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: d.name === picked ? '#F3EEE6' : 'transparent' }}>
                    <span className="text-[14px] truncate" style={{ fontWeight: d.name === picked ? 700 : 400 }}>{nice(d.name)}</span>
                    <span className="flex items-center gap-2"><span className="h-3.5 rounded-r" style={{ width: `${(d[ind] / depMax) * 80}%`, background: shade(d[ind]), border: `1px solid ${d[ind] < cuts[1] ? '#DFC9BB' : 'transparent'}` }} /><span className="text-[14px] tabular-nums font-bold">{num(en, d[ind], 0)}%</span></span>
                  </button>
                ))}
                <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'All employees. A high figure describes local wages; it is not a forecast of job losses. In small departments the survey interviews few people and the figure is rough.' : 'Todos los asalariados. Una cifra alta describe los salarios del lugar; no es un pronóstico de pérdida de empleo. En departamentos pequeños la encuesta entrevista a poca gente y la cifra es gruesa.'}</p>
              </div>
            </div>
          </section>
        )}

        {tab === 'explorar' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? `How many employees earn less than ${soles(x)}?` : `¿Cuántos asalariados ganan menos de ${soles(x)}?`}</h2>
            <p className="text-[16px] mb-6 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? `Choose an amount. The answer counts people by the wages they reported in ${M.survey_year}. It does not predict how wages or jobs would change.` : `Elige un monto. La respuesta cuenta personas según el salario que declararon en ${M.survey_year}. No predice cómo cambiarían los salarios ni el empleo.`}
            </p>
            <div className="max-w-2xl mb-3">
              <input type="range" min={0} max={T.steps.length - 1} value={k} onChange={e => setK(Number(e.target.value))} aria-label={en ? 'Amount in soles' : 'Monto en soles'} className="w-full" style={{ accentColor: TERRA }} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>{soles(T.steps[0])} ({en ? 'today' : 'hoy'})</span><span>{soles(T.steps[T.steps.length - 1])}</span></div>
            </div>
            <div className="flex flex-wrap gap-2 mb-8">
              {[1300, 1400, 1500].filter(v => T.steps.includes(v)).map(v => <button key={v} onClick={() => setK(T.steps.indexOf(v))} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(x === v)}>{soles(v)}{v === M.announced.floor ? (en ? ' (announced)' : ' (anunciado)') : ''}</button>)}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
              <div className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '2.6rem', lineHeight: 1, color: TERRA }}>{people(T.groups.all.between[k])}</p>
                <p className="text-[15px] mt-2">{en ? `earned from ${soles(M.floor)} to under ${soles(x)}` : `ganaban entre ${soles(M.floor)} y menos de ${soles(x)}`}</p>
                <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? `${people(T.weekly4.between[k])} if a month is counted as four weeks` : `${people(T.weekly4.between[k])} si el mes se cuenta como cuatro semanas`}</p>
              </div>
              <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '2.6rem', lineHeight: 1 }}>{people(belowNow + T.groups.all.between[k])}</p>
                <p className="text-[15px] mt-2">{en ? `earned less than ${soles(x)} in all, counting those already under ${soles(M.floor)}` : `ganaban menos de ${soles(x)} en total, contando a quienes ya estaban bajo ${soles(M.floor)}`}</p>
              </div>
              <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '2.6rem', lineHeight: 1 }}>+{num(en, (x / M.floor - 1) * 100, 1)}%</p>
                <p className="text-[15px] mt-2">{en ? `${soles(x - M.floor)} more a month than today's minimum` : `${soles(x - M.floor)} más al mes que el mínimo de hoy`}</p>
              </div>
            </div>
            <p className="text-[15px] mb-8 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? `These counts are approximate, more so for narrow bands. One in four employees is paid by the week and declares round amounts, so the answer depends on how a week is turned into a month. With 4.33 weeks per month, the convention of the study, ${num(en, T.groups.all.below, 1)}% earned less than ${soles(M.floor)}; with four weeks, ${num(en, T.weekly4.below, 1)}%.`
                : `Estos conteos son aproximados, más aún en tramos angostos. Uno de cada cuatro asalariados cobra por semana y declara montos redondos, así que la respuesta depende de cómo se lleva una semana a un mes. Con 4,33 semanas por mes, la convención del estudio, ${num(en, T.groups.all.below, 1)}% ganaba menos de ${soles(M.floor)}; con cuatro semanas, ${num(en, T.weekly4.below, 1)}%.`}
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div>
                <h3 className="text-[16px] font-bold mb-2">{en ? `Who earned from ${soles(M.floor)} to under ${soles(x)}` : `Quiénes ganaban entre ${soles(M.floor)} y menos de ${soles(x)}`}</h3>
                {GROUPS.map(g => (
                  <div key={g.key} className="grid grid-cols-[minmax(0,200px),1fr] items-center gap-3 py-2" style={{ borderTop: `1px solid ${RULE}` }}>
                    <span className="text-[14px]">{en ? g.en : g.es}</span>
                    <span className="flex items-center gap-2"><span className="h-4 rounded-r" style={{ width: `${(T.groups[g.key].between[k] / betweenMax) * 70}%`, minWidth: 2, background: g.key === 'all' ? INK : TERRA }} /><span className="text-[14px] tabular-nums font-bold">{people(T.groups[g.key].between[k])}</span></span>
                  </div>
                ))}
                <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Formal and informal add up to all employees. The private full-time group overlaps with both.' : 'Formales e informales suman el total de asalariados. El grupo de sector privado a tiempo completo se cruza con ambos.'}</p>
              </div>
              <div>
                <h3 className="text-[16px] font-bold mb-2">{en ? 'Where they weigh most among local employees' : 'Dónde pesan más entre los asalariados del lugar'}</h3>
                <div style={{ maxHeight: 330, overflowY: 'auto', paddingRight: 8 }}>
                  {depBetween.map(d => (
                    <div key={d.name} className="grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px]">
                      <span className="text-[14px] truncate">{nice(d.name)}</span>
                      <span className="flex items-center gap-2"><span className="h-3.5 rounded-r" style={{ width: `${(d.share / depBmax) * 62}%`, minWidth: 2, background: TERRA }} /><span className="text-[14px] tabular-nums font-bold">{num(en, d.share, 1)}%</span><span className="text-[13px]" style={{ color: SOFT }}>{people(d.v)}</span></span>
                    </div>
                  ))}
                </div>
                <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Per cent of the department’s employees in that band, and how many people that is.' : 'Porcentaje de los asalariados del departamento en ese tramo, y cuántas personas son.'}</p>
              </div>
            </div>
          </section>
        )}

        <section className="mt-14 pt-5 max-w-3xl" style={{ borderTop: `1px solid ${RULE}` }}>
          <h2 className="text-[16px] font-bold mb-2">{en ? 'How it is made' : 'Cómo se hace'}</h2>
          <p className="text-[15px] mb-3" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
            {en
              ? `Wages are monthly pay in the main job from INEI's National Household Survey (ENAHO): what the worker is paid per day, week, fortnight or month, converted to a month. Employees are dependent workers, including domestic workers. Formal means the workplace pays their health insurance. The changes after each rise come from ongoing research by Carlos César Chávez Padilla, based on INEI's ENAHO and EPEN surveys. The study is under academic review and its results may be updated. With a minimum wage that applies to the whole country there is no untreated region to compare with, which limits what can be concluded: the study shows a pattern in the wage distribution, not an effect on employment.`
              : `Los salarios son el pago mensual en la ocupación principal según la Encuesta Nacional de Hogares (ENAHO) del INEI: lo que el trabajador recibe por día, semana, quincena o mes, llevado a un mes. Asalariados son los trabajadores dependientes, incluidos los del hogar. Formal quiere decir que el centro de trabajo paga su seguro de salud. Los cambios después de cada aumento provienen de una investigación en curso de Carlos César Chávez Padilla, basada en las encuestas ENAHO y EPEN del INEI. El estudio está sometido a revisión académica y sus resultados pueden actualizarse. Como el salario mínimo rige en todo el país, no hay una región sin aumento con la cual comparar, y eso limita lo que se puede concluir: el estudio muestra un patrón en la distribución de salarios, no un efecto sobre el empleo.`}
          </p>
          <p className="text-[15px] mb-3" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
            <b>{en ? 'Correction, 12 December 2026. ' : 'Corrección, 12 de diciembre de 2026. '}</b>
            {en
              ? 'Earlier versions of this section read the survey wage as monthly when for about one in three employees it is paid per day, week or fortnight. All figures were recomputed. The earlier ratios of "jobs that come back", the flows into self-employment and the risk thermometer have been withdrawn: the data do not support them.'
              : 'Las versiones anteriores de esta sección leían el salario de la encuesta como mensual, cuando para cerca de uno de cada tres asalariados es un pago por día, semana o quincena. Todas las cifras se recalcularon. Se retiraron los cocientes de «empleos que regresan», los flujos hacia el autoempleo y el termómetro de riesgo: los datos no los sostienen.'}
          </p>
          <p className="text-[14px]" style={{ color: SOFT }}>
            {en ? 'Sources: INEI (ENAHO, EPEN); El Peruano, D.S. 015-2026-TR. ' : 'Fuentes: INEI (ENAHO, EPEN); El Peruano, D.S. 015-2026-TR. '}
            <a href="/assets/data/minimum_wage.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
          </p>
        </section>
      </div>
    </div>
  );
}
