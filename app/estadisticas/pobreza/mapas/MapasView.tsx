'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

interface Dept { code: string; name: string; rates: Record<string, number>; se: Record<string, number>; change?: { before: number; after: number; diff: number; margin: number } }
interface Data { metadata: { last_year: number; change_periods?: number[][] }; years: number[]; national: Record<string, number>; departments: Dept[] }
interface Next { metadata: { year: number; last_measured: number; national: number; backtest: { years: number; first: number; last: number; inside_95: number; cases: number } }; departments: { code: string; name: string; nowcast: number; lower: number; upper: number }[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
/* Same cuts and shades as the district map: one hue, darker is more poverty, fixed for every year so that the film can be read. */
const CUTS = [10, 20, 30, 45];
const SHADES = ['#F6E7DD', '#EBC3AD', '#DC9475', '#C65D3E', '#8A3520'];
const shade = (r: number) => SHADES[CUTS.filter(c => r >= c).length];
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W, py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const NICE: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();
const STEP = 700, REST = 3500;
const TEAL = '#2B7A78', GREY = '#A9A59C';

export default function MapasView({ data, next, en }: { data: Data; next: Next; en: boolean }) {
  const years = data.years, lastY = years[years.length - 1];
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [i, setI] = useState(years.length - 1);
  const [held, setHeld] = useState(false);
  const [picked, setPicked] = useState('CAJAMARCA');
  const [hover, setHover] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(false);

  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => setShapes(fc.features.map((ft: any) => {
      const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
      return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
    }))).catch(() => setShapes([]));
  }, []);
  /* The film runs by itself, only while it is on screen, and stops for good when the reader takes the slider. */
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (held || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    let wait = 0;
    const t = setInterval(() => {
      if (!seen.current) return;
      setI(v => {
        if (v < years.length - 1) return v + 1;
        if (wait < REST / STEP) { wait += 1; return v; }       // rest on the latest year before starting again
        wait = 0;
        return 0;
      });
    }, STEP);
    return () => clearInterval(t);
  }, [held, years.length]);

  const y = String(years[i]);
  const by = useMemo(() => Object.fromEntries(data.departments.map(d => [d.name, d])), [data]);
  const order = useMemo(() => [...data.departments].sort((a, b) => b.rates[String(lastY)] - a.rates[String(lastY)]), [data, lastY]);
  const top = order[0], second = order[1], low = order[order.length - 1];
  // the first two are told apart only if the gap is wider than the margin of error of the first
  const tie = top.rates[String(lastY)] - second.rates[String(lastY)] < 1.96 * top.se[String(lastY)];
  const n = (v: number) => num(en, v, 1);
  const cur = by[picked];
  const shown = by[hover ?? picked];
  const first = String(years[0]);
  const line = useMemo(() => years.filter(yy => cur.rates[String(yy)] != null).map(yy => ({ d: String(yy), v: cur.rates[String(yy)] })), [cur, years]);
  const lastS = String(lastY);
  /* Average of the last three years against 2017-2019, with the margin of the difference. One-year changes are not shown:
     two halves of the survey's own sample do not agree on them (check_department_change_reliability.py). */
  const moved = useMemo(() => data.departments.filter(d => d.change).map(d => {
    const c = d.change!;
    return { name: d.name, a: c.before, b: c.after, diff: c.diff, margin: c.margin, side: c.diff > c.margin ? 1 : c.diff < -c.margin ? -1 : 0 };
  }).sort((p, q) => q.diff - p.diff), [data]);
  const span = (k: number) => (data.metadata.change_periods?.[k] ?? []).join('–');
  const up = moved.filter(m => m.side > 0).length, down = moved.filter(m => m.side < 0).length;
  const most = moved[0], least = moved[moved.length - 1];
  const MAXR = 45;
  // the level of the current year, only while it is ahead of the last measured one
  const N = next.metadata, ahead = N.year > lastY && N.last_measured === lastY;
  const levels = useMemo(() => [...next.departments].sort((a, b) => b.nowcast - a.nowcast), [next]);

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href="/estadisticas/pobreza" className="hover:underline">{en ? 'Poverty' : 'Pobreza'}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? `Poverty by department, ${years[0]} to ${lastY}` : `Pobreza por departamento, ${years[0]} a ${lastY}`}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {tie
            ? (en ? `${nice(top.name)} and ${nice(second.name)} have the highest poverty: ${n(top.rates[lastS])}% and ${n(second.rates[lastS])}%` : `${nice(top.name)} y ${nice(second.name)} tienen la pobreza más alta: ${n(top.rates[lastS])}% y ${n(second.rates[lastS])}%`)
            : (en ? `${nice(top.name)} has the most poverty: ${n(top.rates[lastS])}%` : `${nice(top.name)} es el departamento con más pobreza: ${n(top.rates[lastS])}%`)}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? `${nice(low.name)} has the least, ${n(low.rates[lastS])}%. In the whole country, ${n(data.national[lastS])} of every 100 people were poor in ${lastY}. These are figures measured by the INEI household survey, not estimates.`
            : `${nice(low.name)} tiene la menor, ${n(low.rates[lastS])}%. En todo el país, ${n(data.national[lastS])} de cada 100 personas eran pobres en ${lastY}. Son cifras medidas por la encuesta de hogares del INEI, no estimaciones.`}
        </p>

        <section className="mb-12" ref={box}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-3">
            <div>
              <p style={{ fontFamily: SERIF, fontSize: '3.4rem', lineHeight: 1 }}>{y}</p>
              <p className="text-[16px] mt-1">{en ? 'Peru' : 'Perú'}: <b>{n(data.national[y])}%</b></p>
            </div>
            <div className="flex-1 min-w-[260px] max-w-[520px]">
              <input type="range" min={0} max={years.length - 1} value={i} aria-label={en ? 'Year' : 'Año'} className="w-full" style={{ accentColor: TERRA }}
                onChange={e => { setHeld(true); setI(Number(e.target.value)); }} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}>
                <span>{years[0]}</span>
                {held ? <button onClick={() => setHeld(false)} className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Run again' : 'Volver a correr'}</button>
                  : <span>{en ? 'Move to stop on a year' : 'Mueve para detenerte en un año'}</span>}
                <span>{lastY}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,420px),1fr] gap-10">
            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
                <span className="text-[14px]" style={{ color: SOFT }}>{shown && <><b style={{ color: INK }}>{nice(shown.name)}</b> · {shown.rates[y] != null ? `${n(shown.rates[y])}%` : '—'}</>}</span>
              </div>
              <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? `Map of poverty by department in ${y}` : `Mapa de pobreza por departamento en ${y}`} onMouseLeave={() => setHover(null)}>
                {shapes.map(s => {
                  const d = by[s.name], r = d?.rates[y];
                  return <path key={s.name} d={s.d} fill={r != null ? shade(r) : '#EFECE6'} stroke="#FAF8F4" strokeWidth="1" style={{ cursor: 'pointer', transition: 'fill 400ms' }}
                    onMouseEnter={() => setHover(s.name)} onClick={() => d && setPicked(s.name)} />;
                })}
                {shapes.filter(s => s.name === picked || s.name === hover).map(s => <path key={`o-${s.name}`} d={s.d} fill="none" stroke={INK} strokeWidth="2" pointerEvents="none" />)}
              </svg>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[13px]" style={{ color: SOFT }}>
                {SHADES.map((c, k) => (
                  <span key={c} className="flex items-center gap-1.5">
                    <span className="inline-block w-4 h-4 rounded-sm" style={{ background: c, border: `1px solid ${RULE}` }} />
                    {k === 0 ? (en ? `under ${CUTS[0]}%` : `menos de ${CUTS[0]}%`) : k === SHADES.length - 1 ? (en ? `${CUTS[k - 1]}% or more` : `${CUTS[k - 1]}% o más`) : `${CUTS[k - 1]} ${en ? 'to' : 'a'} ${CUTS[k]}%`}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-[16px] font-bold mb-2">{en ? `Poverty in ${y}, department by department` : `Pobreza en ${y}, departamento por departamento`}</h2>
              {order.map(d => {
                const r = d.rates[y];
                return (
                  <button key={d.code} onClick={() => setPicked(d.name)} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)}
                    className="w-full grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: d.name === picked ? '#F3EEE6' : 'transparent' }}>
                    <span className="text-[14px] truncate" style={{ fontWeight: d.name === picked ? 700 : 400 }}>{nice(d.name)}</span>
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 rounded-r" style={{ width: `${((r ?? 0) / 100) * 86}%`, minWidth: 2, background: r != null ? shade(r) : RULE, border: `1px solid ${r != null && r < CUTS[1] ? '#DFC9BB' : 'transparent'}`, transition: 'width 400ms, background 400ms' }} />
                      <span className="text-[14px] tabular-nums font-bold">{r != null ? `${n(r)}%` : '—'}</span>
                    </span>
                  </button>
                );
              })}
              <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? `Order: from most to least poverty in ${lastY}. It stays fixed so that each bar can be followed.` : `Orden: de más a menos pobreza en ${lastY}. Se mantiene fijo para poder seguir cada barra.`}</p>
            </div>
          </div>
        </section>

        {ahead && (
          <section className="mb-14" id="nowcast">
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? `How much poverty each department would have in ${N.year}` : `Cuánta pobreza tendría cada departamento en ${N.year}`}</h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? `Qhawarina’s estimate of the level in ${N.year}, before INEI publishes it. The dot is the estimate and the bar is the range where the measured figure should fall. In tests on ${N.backtest.years} past years, it fell inside in ${N.backtest.inside_95}% of cases.`
                : `Estimación de Qhawarina del nivel de ${N.year}, antes de que el INEI lo publique. El punto es la estimación y la barra es el rango donde debería caer la cifra medida. En las pruebas con ${N.backtest.years} años pasados cayó dentro en ${N.backtest.inside_95}% de los casos.`}
            </p>
            <div className="max-w-[820px]">
              {levels.map(m => {
                const x = (v: number) => `${(Math.min(v, 50) / 50) * 100}%`;
                return (
                  <button key={m.code} onClick={() => setPicked(m.name)} className="w-full grid grid-cols-[minmax(0,108px),1fr,56px] sm:grid-cols-[130px,1fr,150px] items-center gap-3 py-[5px] text-left"
                    style={{ background: m.name === picked ? '#F3EEE6' : 'transparent' }}
                    aria-label={en ? `${nice(m.name)}: ${n(m.nowcast)}%, between ${n(m.lower)}% and ${n(m.upper)}%` : `${nice(m.name)}: ${n(m.nowcast)}%, entre ${n(m.lower)}% y ${n(m.upper)}%`}>
                    <span className="text-[14px] truncate" style={{ fontWeight: m.name === picked ? 700 : 400 }}>{nice(m.name)}</span>
                    <span className="relative block h-4">
                      <span className="absolute top-1/2 left-0 right-0 h-px" style={{ background: RULE }} />
                      <span className="absolute -top-1 -bottom-1 w-px" style={{ left: x(N.national), background: INK, opacity: 0.35 }} />
                      <span className="absolute top-1/2 -translate-y-1/2 h-[7px] rounded-full" style={{ left: x(m.lower), width: `calc(${x(m.upper)} - ${x(m.lower)})`, background: '#EBC3AD' }} />
                      <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[12px] h-[12px] rounded-full" style={{ left: x(m.nowcast), background: TERRA }} />
                    </span>
                    <span className="text-[14px] tabular-nums text-right"><b>{n(m.nowcast)}%</b><span className="hidden sm:inline" style={{ color: SOFT }}>{en ? `  ${n(m.lower)} to ${n(m.upper)}` : `  ${n(m.lower)} a ${n(m.upper)}`}</span></span>
                  </button>
                );
              })}
              <div className="grid grid-cols-[minmax(0,108px),1fr,56px] sm:grid-cols-[130px,1fr,150px] gap-3 text-[13px] mt-1" style={{ color: SOFT }}>
                <span /><span className="flex justify-between"><span>0%</span><span>10%</span><span>20%</span><span>30%</span><span>40%</span><span>50%</span></span><span />
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-[14px]" style={{ color: SOFT }}>
                <span className="flex items-center gap-1.5"><span className="inline-block w-[12px] h-[12px] rounded-full" style={{ background: TERRA }} />{en ? `Estimate for ${N.year}` : `Estimación para ${N.year}`}</span>
                <span className="flex items-center gap-1.5"><span className="inline-block w-6 h-[7px] rounded-full" style={{ background: '#EBC3AD' }} />{en ? 'Range' : 'Rango'}</span>
                <span className="flex items-center gap-1.5"><span className="inline-block w-px h-4" style={{ background: INK, opacity: 0.5 }} />{en ? `Peru, ${n(N.national)}%` : `Perú, ${n(N.national)}%`}</span>
              </div>
              <p className="text-[14px] mt-3" style={{ color: SOFT, lineHeight: 1.6 }}>
                {en
                  ? `The estimate takes the poverty measured in each department in ${lastY} and moves it with the change expected for the whole country. It shows where there is more and less poverty, not which departments improved or worsened this year.`
                  : `La estimación parte de la pobreza medida en cada departamento en ${lastY} y la mueve con el cambio esperado para todo el país. Muestra dónde hay más y menos pobreza, no qué departamentos mejoraron o empeoraron este año.`}
              </p>
            </div>
          </section>
        )}

        <section className="mb-14">
          <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'What changed since before the pandemic' : 'Qué cambió desde antes de la pandemia'}</h2>
          <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {en
              ? `Poverty in ${span(1)} is higher than in ${span(0)} in ${up} departments and lower in ${down}. In the other ${moved.length - up - down} the difference is within the survey's margin of error. The largest rise is in ${nice(most.name)}, from ${n(most.a)}% to ${n(most.b)}%, and the largest fall in ${nice(least.name)}, from ${n(least.a)}% to ${n(least.b)}%.`
              : `La pobreza de ${span(1)} es mayor que la de ${span(0)} en ${up} departamentos y menor en ${down}. En los otros ${moved.length - up - down} la diferencia está dentro del margen de error de la encuesta. La mayor subida es la de ${nice(most.name)}, de ${n(most.a)}% a ${n(most.b)}%, y la mayor bajada la de ${nice(least.name)}, de ${n(least.a)}% a ${n(least.b)}%.`}
          </p>
          <div className="max-w-[820px]">
            {moved.map(m => {
              const c = m.side > 0 ? TERRA : m.side < 0 ? TEAL : GREY, x = (v: number) => `${(v / MAXR) * 100}%`;
              return (
                <button key={m.name} onClick={() => setPicked(m.name)} className="w-full grid grid-cols-[minmax(0,108px),1fr,64px] sm:grid-cols-[130px,1fr,72px] items-center gap-3 py-[5px] text-left"
                  style={{ background: m.name === picked ? '#F3EEE6' : 'transparent' }}
                  aria-label={en ? `${nice(m.name)}: ${n(m.a)}% in ${span(0)}, ${n(m.b)}% in ${span(1)}` : `${nice(m.name)}: ${n(m.a)}% en ${span(0)}, ${n(m.b)}% en ${span(1)}`}>
                  <span className="text-[14px] truncate" style={{ fontWeight: m.side || m.name === picked ? 700 : 400 }}>{nice(m.name)}</span>
                  <span className="relative block h-4">
                    <span className="absolute top-1/2 left-0 right-0 h-px" style={{ background: RULE }} />
                    <span className="absolute top-1/2 -translate-y-1/2 h-[3px]" style={{ left: x(Math.min(m.a, m.b)), width: x(Math.abs(m.diff)), background: c }} />
                    <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full" style={{ left: x(m.a), background: '#FAF8F4', border: `2px solid ${c}` }} />
                    <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[12px] h-[12px] rounded-full" style={{ left: x(m.b), background: c }} />
                  </span>
                  <span className="text-[14px] tabular-nums text-right font-bold" style={{ color: m.side ? c : SOFT }}>{m.diff > 0 ? '+' : '−'}{n(Math.abs(m.diff))}</span>
                </button>
              );
            })}
            <div className="grid grid-cols-[minmax(0,108px),1fr,64px] sm:grid-cols-[130px,1fr,72px] gap-3 text-[13px] mt-1" style={{ color: SOFT }}>
              <span /><span className="flex justify-between"><span>0%</span><span>15%</span><span>30%</span><span>45%</span></span><span className="text-right">{en ? 'points' : 'puntos'}</span>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-[14px]" style={{ color: SOFT }}>
              <span className="flex items-center gap-1.5"><span className="inline-block w-[11px] h-[11px] rounded-full" style={{ border: `2px solid ${INK}` }} />{span(0)}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-[12px] h-[12px] rounded-full" style={{ background: INK }} />{span(1)}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[3px]" style={{ background: TERRA }} />{en ? 'higher' : 'mayor'}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[3px]" style={{ background: TEAL }} />{en ? 'lower' : 'menor'}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[3px]" style={{ background: GREY }} />{en ? 'no clear change' : 'sin cambio claro'}</span>
            </div>
            <p className="text-[14px] mt-3" style={{ color: SOFT, lineHeight: 1.6 }}>
              {en
                ? 'Each point is the average of three years, which brings together enough households to compare. The change from one year to the next is not shown because the sample of a single year is too small to measure it in each department.'
                : 'Cada punto es el promedio de tres años, que reúne suficientes hogares para comparar. No se muestra el cambio de un año al siguiente porque la muestra de un solo año es muy pequeña para medirlo en cada departamento.'}
            </p>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? `${nice(cur.name)}, year by year` : `${nice(cur.name)}, año por año`}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {en
              ? `From ${n(cur.rates[first])}% in ${first} to ${n(cur.rates[lastS])}% in ${lastY}. The country went from ${n(data.national[first])}% to ${n(data.national[lastS])}%. With the households interviewed in ${nice(cur.name)}, the ${lastY} figure could be about ${n(1.96 * cur.se[lastS])} points higher or lower.`
              : `De ${n(cur.rates[first])}% en ${first} a ${n(cur.rates[lastS])}% en ${lastY}. El país pasó de ${n(data.national[first])}% a ${n(data.national[lastS])}%. Con los hogares entrevistados en ${nice(cur.name)}, la cifra de ${lastY} podría ser unos ${n(1.96 * cur.se[lastS])} puntos mayor o menor.`}
          </p>
          <div className="flex flex-wrap gap-2 mb-4">
            {[...data.departments].sort((a, b) => nice(a.name).localeCompare(nice(b.name), 'es')).map(d => (
              <button key={d.code} onClick={() => setPicked(d.name)} aria-pressed={picked === d.name} className="text-[14px] px-3 py-1.5 rounded-full"
                style={{ background: picked === d.name ? TERRA : 'white', color: picked === d.name ? 'white' : INK, border: `1px solid ${picked === d.name ? TERRA : RULE}`, fontWeight: picked === d.name ? 700 : 400 }}>
                {nice(d.name)}
              </button>
            ))}
          </div>
          <LiveChart id={`dep-${cur.code}`} points={line} en={en} dec={1} suf="%" height={320} color={INK} ranges={false}
            cite={{ what: `${en ? 'Monetary poverty in' : 'Pobreza monetaria en'} ${nice(cur.name)}`, source: en ? 'INEI, ENAHO, rates computed by Qhawarina' : 'INEI, ENAHO, tasas calculadas por Qhawarina' }} />
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI, National Household Survey (ENAHO). Qhawarina computes the rates from the survey files; the national figures match the official ones every year. ' : 'Fuente: INEI, Encuesta Nacional de Hogares (ENAHO). Qhawarina calcula las tasas con los archivos de la encuesta; las cifras nacionales coinciden con las oficiales todos los años. '}
          <Link href="/estadisticas/pobreza/distritos" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'See poverty by district' : 'Ver la pobreza por distrito'}</Link>
          {' · '}
          <a href="/assets/data/poverty_departments.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
