'use client';
import { useChartWidth } from '@/app/components/useChartWidth';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import PageSkeleton from '../../components/PageSkeleton';
import { DenguePlaces, PlaceSearch, RankTitle, usePlaces, type Level, type Pick } from './DenguePlaces';

interface Area {
  name: string; population: number; cases_year: number; incidence_year: number; cases_last_year_same_weeks: number;
  cases_recent: number; incidence_recent: number; cases_before: number; deaths: number; deaths_under_investigation: number;
  peak_week: string | null; weekly: number[];
}
interface Data {
  metadata: { year: number; cut_week: number; cut_date: string; recent_weeks: number; recent_first_week: number; recent_last_week: number; probable_share_recent: number; generated_at: string };
  weeks: string[]; week_start: string[]; national: Area; departments: Area[];
}
type Metric = 'incidence_recent' | 'incidence_year';
type Ring = [number, number][];
interface Shape { name: string; d: string }

const INK = '#2D3142', TERRA = '#C65D3E', TEAL_TEXT = '#1F776C', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONO = 'var(--font-mono, ui-monospace, monospace)';
/* One hue, light to dark: more cases per inhabitant, darker. */
const RAMP = ['#F4ECE1', '#F0D2BC', '#E6AC8A', '#D5805B', '#B9553A', '#8E2F1B'];
const NICE: Record<string, string> = {
  'AMAZONAS': 'Amazonas', 'ANCASH': 'Áncash', 'APURIMAC': 'Apurímac', 'AREQUIPA': 'Arequipa', 'AYACUCHO': 'Ayacucho', 'CAJAMARCA': 'Cajamarca',
  'CALLAO': 'Callao', 'CUSCO': 'Cusco', 'HUANCAVELICA': 'Huancavelica', 'HUANUCO': 'Huánuco', 'ICA': 'Ica', 'JUNIN': 'Junín',
  'LA LIBERTAD': 'La Libertad', 'LAMBAYEQUE': 'Lambayeque', 'LIMA': 'Lima', 'LORETO': 'Loreto', 'MADRE DE DIOS': 'Madre de Dios',
  'MOQUEGUA': 'Moquegua', 'PASCO': 'Pasco', 'PIURA': 'Piura', 'PUNO': 'Puno', 'SAN MARTIN': 'San Martín', 'TACNA': 'Tacna',
  'TUMBES': 'Tumbes', 'UCAYALI': 'Ucayali', 'PERU': 'Perú',
};
const nice = (n: string) => NICE[n] ?? n;
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W;
const py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;

/* Fixed class breaks, the same all year: a department changes colour only when its own incidence changes.
   Descriptive cuts chosen by Qhawarina, not official alert levels. */
const BREAKS: Record<'incidence_recent' | 'incidence_year', number[]> = {
  incidence_recent: [20, 100, 250, 500],
  incidence_year: [50, 250, 750, 1500],
};
const classOf = (v: number, br: number[]) => { if (v <= 0) return 0; const i = br.findIndex(b => v <= b); return i === -1 ? RAMP.length - 1 : i + 1; };
const NO_DATA = '#D9D5CE';

function WeeklyChart({ area, data, loc, isEn }: { area: Area; data: Data; loc: string; isEn: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const [chartRef,W] = useChartWidth();
  const H = 250, L = 52, R = 16, T = 12, B = 26;
  const n = area.weekly.length;
  const hiRaw = Math.max(...area.weekly, 1);
  const stepSize = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].find(st => hiRaw / st <= 5) ?? 20000;
  const hi = Math.ceil(hiRaw / stepSize) * stepSize;
  const bw = (W - L - R) / n;
  const x = (i: number) => L + i * bw;
  const y = (v: number) => T + (1 - v / hi) * (H - T - B);
  const ticks: number[] = []; for (let t = 0; t <= hi + 1e-9; t += stepSize) ticks.push(t);
  const years = data.weeks.map((w, i) => ({ w, i })).filter(({ w }) => w.endsWith('-01'));
  const firstRecent = n - data.metadata.recent_weeks;
  const nf = (v: number) => v.toLocaleString(loc === 'en-US' ? loc : 'de-DE');      // 154.875 and 4,5, as in the rest of the site
  const pick = (cx: number, el: SVGSVGElement) => {
    const bx = el.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.floor((((cx - bx.left) / bx.width) * W - L) / bw))));
  };
  return (
    <div className="relative">
      <svg ref={chartRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" role="img" aria-label={isEn ? 'Weekly dengue cases' : 'Casos semanales de dengue'}
        onMouseLeave={() => setHover(null)} onMouseMove={e => pick(e.clientX, e.currentTarget)}
        onTouchStart={e => pick(e.touches[0].clientX, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.currentTarget)}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? INK : '#DDD7CD'} strokeOpacity={t === 0 ? 0.55 : 1} />
            <text x={L - 7} y={y(t) + 4} textAnchor="end" fontSize="12.5" fill={MUTED}>{nf(t)}</text>
          </g>
        ))}
        {years.map(({ w, i }) => (
          <g key={w}>
            <line x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="#DDD7CD" strokeDasharray="2 4" />
            <text x={x(i) + 4} y={H - 8} fontSize="12.5" fill={MUTED}>{w.slice(0, 4)}</text>
          </g>
        ))}
        {area.weekly.map((v, i) => v > 0 && (
          <rect key={i} x={x(i)} y={y(v)} width={Math.max(bw - 0.4, 0.6)} height={y(0) - y(v)}
            fill={TERRA} opacity={hover === i ? 1 : i >= firstRecent ? 0.45 : 0.85} />
        ))}
        {hover != null && <line x1={x(hover) + bw / 2} x2={x(hover) + bw / 2} y1={T} y2={H - B} stroke={INK} opacity="0.3" pointerEvents="none" />}
      </svg>
      {hover != null && (
        <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
          style={{ left: `${((x(hover) + bw / 2) / W) * 100}%`, top: 4, transform: `translateX(${x(hover) > W * 0.55 ? '-108%' : '12px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
          <div style={{ color: MUTED }}>
            {isEn ? 'Week' : 'Semana'} {Number(data.weeks[hover].slice(5))}, {data.weeks[hover].slice(0, 4)} · {isEn ? 'from' : 'desde el'} {new Date(`${data.week_start[hover]}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'short' })}
          </div>
          <div className="text-base font-bold">{nf(area.weekly[hover])} {isEn ? 'cases' : 'casos'}</div>
          {hover >= firstRecent && <div style={{ color: MUTED }}>{isEn ? 'Still incomplete' : 'Todavía incompleta'}</div>}
        </div>
      )}
    </div>
  );
}

export default function DenguePage() {
  const isEn = useLocale() === 'en';
  const loc = isEn ? 'en-US' : 'es-PE';
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [metric, setMetric] = useState<Metric>('incidence_recent');
  const [picked, setPicked] = useState<string | null>(null);
  const places = usePlaces();
  const [level, setLevel] = useState<Level>('dep');
  const [spot, setSpot] = useState<Pick | null>(null);
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(null);

  useEffect(() => {
    fetch(`/assets/data/dengue_map.json?v=${new Date().toISOString().slice(0, 13)}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Data) => { if (!d?.departments?.length) throw new Error('shape'); setData(d); })
      .catch(() => setFailed(true));
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => {
      setShapes(fc.features.map((ft: any) => {
        const polys: Ring[][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
        const d = polys.map(p => p[0].map((c, i) => `${i ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('');
        return { name: ft.properties.NOMBDEP as string, d };
      }));
    }).catch(() => setShapes([]));
  }, []);

  // The film, on request: the map runs once through the last 52 weeks (cases of the four weeks up to each one), then rests on the present.
  const [film, setFilm] = useState(false);
  const [wk, setWk] = useState(0);
  const [held, setHeld] = useState(false);
  const FILM_WEEKS = 52;
  useEffect(() => {
    if (!film || held || !data) return;
    const t = setTimeout(() => (wk >= FILM_WEEKS - 1 ? setFilm(false) : setWk(wk + 1)), wk >= FILM_WEEKS - 1 ? 3000 : 230);
    return () => clearTimeout(t);
  }, [film, held, data, wk]);

  const byName = useMemo(() => Object.fromEntries((data?.departments ?? []).map(d => [d.name, d])), [data]);
  const breaks = BREAKS[metric];

  if (failed) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#FAF8F4' }}>
      <p className="text-red-500 font-medium">{isEn ? 'Error loading data.' : 'Error cargando datos.'}</p>
    </div>
  );
  if (!data) return <PageSkeleton cards={2} />;

  const M = data.metadata, N = data.national;
  const nf = (v: number, dec = 0) => v.toLocaleString(isEn ? 'en-US' : 'de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const cutDate = new Date(`${M.cut_date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const shown = byName[picked ?? ''] ?? [...data.departments].sort((a, b) => b.cases_recent - a.cases_recent)[0];
  const last = data.weeks.length - 2;                      // the newest week is still being reported
  const wkNow = N.weekly[last], wkPct = 100 * (wkNow / N.weekly[last - 1] - 1);
  const dm = (d: Date) => d.toLocaleDateString(isEn ? 'en-US' : 'es-PE', { day: 'numeric', month: 'long' });
  const wk0 = new Date(`${data.week_start[last]}T12:00:00`), wkSpan = `${dm(wk0)} ${isEn ? 'to' : 'al'} ${dm(new Date(wk0.getTime() + 6 * 864e5))}`;
  // The ranking always shows the present, also while the film runs on the map.
  const filmIdx = data.weeks.length - FILM_WEEKS + wk;
  const cases4 = (a: Area) => a.weekly.slice(Math.max(filmIdx - 3, 0), filmIdx + 1).reduce((x, y) => x + y, 0);
  const valueOf = (a: Area) => film ? (a.population ? (cases4(a) / a.population) * 1e5 : 0) : a[metric];
  const colorOf = (name: string) => { const a = byName[name]; return a ? RAMP[classOf(valueOf(a), film ? BREAKS.incidence_recent : breaks)] : NO_DATA; };
  const filmDate = new Date(`${data.week_start[filmIdx]}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  const rows = [...data.departments].sort((a, b) => b[metric] - a[metric]);
  const barMax = Math.max(...data.departments.map(d => d[metric]), 1);
  const h = hover ? byName[hover.name] : null;
  const metricLabel = metric === 'incidence_recent'
    ? (isEn ? `Cases per 100 thousand inhabitants in the last ${M.recent_weeks} weeks, from ${dm(new Date(`${data.week_start[data.weeks.length - M.recent_weeks]}T12:00:00`))} to ${cutDate}. The most recent week is incomplete` : `Casos por 100 mil habitantes en las últimas ${M.recent_weeks} semanas, del ${dm(new Date(`${data.week_start[data.weeks.length - M.recent_weeks]}T12:00:00`))} al ${cutDate}. La semana más reciente está incompleta`)
    : (isEn ? `Cases per 100 thousand inhabitants, ${M.year} so far` : `Casos por 100 mil habitantes, en lo que va de ${M.year}`);
  const chip = (on: boolean) => ({ background: on ? INK : 'transparent', color: on ? 'white' : INK, border: `1px solid ${on ? INK : RULE}` });

  return (
    <div className="min-h-screen pb-14" style={{ backgroundColor: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <nav className="text-sm mb-8" style={{ color: MUTED }}>
          <Link href="/estadisticas" className="hover:underline">{isEn ? 'Statistics' : 'Estadísticas'}</Link>
        </nav>

        <header className="mb-10">
          <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
            {isEn ? 'Qhawarina · Observatory' : 'Qhawarina · Observatorio'}
          </span>
          <h1 className="text-3xl sm:text-4xl mt-3 mb-2 text-balance" style={{ fontFamily: SERIF }}>
            {isEn ? 'Dengue in Peru, week by week' : 'El dengue en el Perú, semana a semana'}
          </h1>
          <div className="leading-none my-3" style={{ fontFamily: SERIF, fontSize: 'clamp(3.5rem, 12vw, 7rem)', color: TERRA, letterSpacing: '-0.02em' }}>
            {nf(wkNow)}
          </div>
          <p className="text-lg" style={{ color: '#4A4E5C' }}>
            {isEn
              ? `dengue cases in the week from ${wkSpan}, ${nf(Math.abs(wkPct), 2)}% ${wkPct >= 0 ? 'more' : 'fewer'} than the week before.`
              : `casos de dengue en la semana del ${wkSpan}, ${nf(Math.abs(wkPct), 2)}% ${wkPct >= 0 ? 'más' : 'menos'} que en la semana anterior.`}
          </p>
          <p className="text-sm mt-1" style={{ color: MUTED }}>
            {isEn ? 'Confirmed and probable cases. The figure can still change because reports keep arriving. The following week is incomplete.' : 'Casos confirmados y probables. La cifra todavía puede cambiar porque siguen llegando reportes. La semana siguiente está incompleta.'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px mt-6 rounded-2xl overflow-hidden" style={{ background: RULE, border: `1px solid ${RULE}` }}>
            {[
              [isEn ? `Cases in ${M.year}` : `Casos en ${M.year}`, nf(N.cases_year), isEn ? `up to ${cutDate}` : `hasta el ${cutDate}`],
              [isEn ? 'Per 100 thousand people' : 'Por 100 mil habitantes', nf(N.incidence_year, 1), isEn ? `${M.year} so far` : `en lo que va de ${M.year}`],
              [isEn ? 'Deaths from dengue' : 'Fallecidos por dengue', nf(N.deaths), isEn ? `and ${nf(N.deaths_under_investigation)} deaths under investigation` : `y ${nf(N.deaths_under_investigation)} fallecidos en investigación`],
              [isEn ? `Same weeks of ${M.year - 1}` : `Mismas semanas de ${M.year - 1}`, nf(N.cases_last_year_same_weeks), isEn ? 'cases' : 'casos'],
            ].map(([a, b, c]) => (
              <div key={a} className="px-4 py-3" style={{ background: PAPER }}>
                <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>{a}</div>
                <div className="text-xl font-bold tabular-nums">{b}</div>
                <div className="text-xs" style={{ color: MUTED }}>{c}</div>
              </div>
            ))}
          </div>
        </header>

        <section className="mb-14">
          <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'How many cases are there each week?' : '¿Cuántos casos hay cada semana?'}</h2>
          <p className="text-sm mb-3" style={{ color: MUTED }}>{isEn ? `Whole country, since 2021. The last ${M.recent_weeks} weeks, in a lighter colour, are still incomplete.` : `Todo el país, desde 2021. Las últimas ${M.recent_weeks} semanas, en color más claro, todavía están incompletas.`}</p>
          <WeeklyChart area={N} data={data} loc={loc} isEn={isEn} />
        </section>

        <section className="mb-10">
          <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'Where are the cases?' : '¿Dónde están los casos?'}</h2>
          <p className="text-sm mb-4" style={{ color: MUTED }}>{level === 'dep' ? <>{film ? (isEn ? 'Cases per 100 thousand inhabitants in the four weeks up to each date. The map stops while the cursor is on it' : 'Casos por 100 mil habitantes en las cuatro semanas hasta cada fecha. El mapa se detiene mientras el cursor está encima') : metricLabel}. {isEn ? 'Click a department to see its weeks.' : 'Haz clic en un departamento para ver sus semanas.'}</>
            : (isEn ? `Confirmed and probable cases of ${M.year} up to the report of ${cutDate}. The Ministry publishes only the total of the year for provinces and districts, so the weekly change is what each report adds, and it can include cases of earlier weeks.`
              : `Casos confirmados y probables de ${M.year} hasta el reporte del ${cutDate}. Para provincias y distritos el Ministerio publica solo el acumulado del año, así que el cambio semanal es lo que agrega cada reporte, y puede incluir casos de semanas anteriores.`)}</p>
          {places && <PlaceSearch places={places.places} isEn={isEn} depName={nice} onPick={p => { setLevel(p.level); setSpot(p); if (p.level === 'dep') { setPicked(p.dep); setFilm(false); } }} />}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-4">
            {places && <div className="flex gap-1.5">
              {(['dep', 'prov', 'dist'] as Level[]).map(l => (
                <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l} className="px-4 py-2 rounded-full text-sm font-semibold"
                  style={{ background: level === l ? TERRA : 'transparent', color: level === l ? 'white' : INK, border: `1px solid ${level === l ? TERRA : INK}` }}>
                  {l === 'dep' ? (isEn ? 'Department' : 'Departamento') : l === 'prov' ? (isEn ? 'Province' : 'Provincia') : (isEn ? 'District' : 'Distrito')}
                </button>))}
            </div>}
            {level === 'dep' && (
            <div className="flex gap-1.5">
              <button onClick={() => { setFilm(false); setMetric('incidence_recent'); }} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chip(!film && metric === 'incidence_recent')}>
                {isEn ? `Last ${M.recent_weeks} weeks` : `Últimas ${M.recent_weeks} semanas`}
              </button>
              <button onClick={() => { setFilm(false); setMetric('incidence_year'); }} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chip(!film && metric === 'incidence_year')}>
                {isEn ? `All of ${M.year}` : `Todo ${M.year}`}
              </button>
              <button onClick={() => { setFilm(true); setMetric('incidence_recent'); setWk(0); }} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chip(film)}>
                {isEn ? '▶ See how it spread this year' : '▶ Ver cómo avanzó en el año'}
              </button>
            </div>
            )}
          </div>
          {level !== 'dep' && places && <DenguePlaces level={level} data={places} pick={spot} setPick={setSpot} isEn={isEn} depName={nice} nf={nf} />}
          {level === 'dep' && (
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr),minmax(0,1fr)] gap-8 items-center">
            <div className="py-4 relative"  onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
              {film && (
                <div className="absolute top-4 right-4 text-right pointer-events-none">
                  <div className="text-sm font-bold tabular-nums">{isEn ? 'Week of' : 'Semana del'} {filmDate}</div>
                  <div className="text-xs" style={{ color: MUTED }}>{nf(cases4(N))} {isEn ? 'cases in four weeks' : 'casos en cuatro semanas'}</div>
                  <div className="h-1 mt-1.5 rounded-full ml-auto" style={{ width: '9rem', background: RULE }}>
                    <div className="h-1 rounded-full" style={{ width: `${((wk + 1) / FILM_WEEKS) * 100}%`, background: TERRA, transition: 'width .2s linear' }} />
                  </div>
                </div>
              )}
              <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={isEn ? 'Map of dengue by department' : 'Mapa del dengue por departamento'}
                onMouseLeave={() => setHover(null)}>
                {shapes.map(s => (
                  <path key={s.name} d={s.d} fill={colorOf(s.name)} stroke={shown.name === s.name ? INK : PAPER} strokeWidth={shown.name === s.name ? 2 : 1} strokeLinejoin="round"
                    style={{ cursor: 'pointer', transition: 'fill .2s linear' }} onClick={() => setPicked(picked === s.name ? null : s.name)}
                    onMouseMove={e => { const b = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setHover({ name: s.name, x: ((e.clientX - b.left) / b.width) * 100, y: ((e.clientY - b.top) / b.height) * 100 }); }} />
                ))}
                <text x={MAP_W - 6} y={MAP_H - 10} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.75" textAnchor="end">qhawarina.pe</text>
                {shapes.filter(s => s.name === shown.name).map(s => <path key="sel" d={s.d} fill="none" stroke={INK} strokeWidth="2" pointerEvents="none" />)}
              </svg>
              {hover && h && (
                <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
                  style={{ left: `${hover.x}%`, top: `${hover.y}%`, transform: `translate(${hover.x > 55 ? '-108%' : '14px'}, ${hover.y > 70 ? '-110%' : '10px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK, minWidth: '11rem' }}>
                  <div className="font-bold text-sm mb-0.5">{nice(h.name)}</div>
                  <div>{nf(valueOf(h), 1)} {isEn ? 'per 100 thousand' : 'por 100 mil'}</div>
                  <div style={{ color: MUTED }}>{nf(film ? cases4(h) : metric === 'incidence_recent' ? h.cases_recent : h.cases_year)} {isEn ? 'cases' : 'casos'}{film ? (isEn ? ' in the four weeks to that date' : ' en las cuatro semanas hasta esa fecha') : ''}</div>
                </div>
              )}
              <div className="flex items-center gap-1 mt-2 text-[11px]" style={{ color: MUTED }}>
                {RAMP.map((c, i) => (
                  <div key={c} className="flex-1">
                    <div className="h-2.5" style={{ background: c, borderRadius: i === 0 ? '4px 0 0 4px' : i === RAMP.length - 1 ? '0 4px 4px 0' : 0 }} />
                    <div className="mt-1 tabular-nums">{i === 0 ? '0' : i === RAMP.length - 1 ? `> ${nf(breaks[breaks.length - 1])}` : `≤ ${nf(breaks[i - 1])}`}</div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="rounded-2xl px-6 py-5" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
                <p className="text-xs" style={{ color: MUTED }}>{isEn ? 'Department' : 'Departamento'}</p>
                <p className="text-3xl mb-4" style={{ fontFamily: SERIF }}>{nice(shown.name)}</p>
                <div className="grid grid-cols-2 gap-5">
                  {[
                    [nf(shown.weekly[last]), isEn ? `cases in the week from ${wkSpan}` : `casos en la semana del ${wkSpan}`],
                    [nf(shown.weekly[last - 1]), isEn ? 'the week before' : 'la semana anterior'],
                    [nf(shown.cases_year), isEn ? `cases in ${M.year}` : `casos en ${M.year}`],
                    [nf(shown.deaths), isEn ? `deaths in ${M.year}` : `muertes en ${M.year}`],
                  ].map(([v, l]) => <div key={l}><div className="text-3xl font-bold tabular-nums">{v}</div><div className="text-sm" style={{ color: MUTED }}>{l}</div></div>)}
                </div>
                <p className="text-sm font-semibold mt-5 mb-1">{isEn ? `Cases per week in ${nice(shown.name)}` : `Casos por semana en ${nice(shown.name)}`}</p>
                <WeeklyChart area={shown} data={data} loc={loc} isEn={isEn} />
              </div>
              <p className="text-sm mt-3" style={{ color: MUTED }}>{isEn ? 'Click the map to see another department.' : 'Haz clic en el mapa para ver otro departamento.'}</p>
            </div>
          </div>
          )}
          {level === 'dep' && (
          <div>
            <RankTitle what={isEn ? 'Which departments have more cases for their population?' : '¿Qué departamentos tienen más casos para su población?'}
              how={`${metricLabel}.`} />
                {rows.map(d => {
                  const v = d[metric];
                  return (
                    <button key={d.name} onClick={() => setPicked(picked === d.name ? null : d.name)}
                      className="w-full grid grid-cols-[7.5rem,1fr,3.5rem] items-center gap-3 py-1.5 text-left text-sm hover:bg-[#FBF6EE]"
                      style={{ background: picked === d.name ? '#FBF6EE' : undefined }}>
                      <span className="truncate" style={{ fontWeight: picked === d.name ? 700 : 500 }}>{nice(d.name)}</span>
                      <span className="h-3.5 rounded-r" style={{ width: `${Math.max((v / barMax) * 100, 0.8)}%`, background: RAMP[classOf(v, breaks)], border: `1px solid ${RULE}`, transition: 'width .2s linear, background .2s linear' }} />
                      <span className="text-right tabular-nums font-bold">{nf(v, 0)}</span>
                    </button>
                  );
                })}
          </div>
          )}
        </section>


        <section className="pt-8" style={{ borderTop: `1px solid ${RULE}` }}>
          <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{isEn ? 'How to read these figures' : 'Cómo leer estas cifras'}</h2>
          <p className="leading-relaxed mb-3" style={{ color: '#4A4E5C' }}>
            {isEn
              ? 'They are the confirmed and probable cases that health facilities report to the Ministry of Health, counted in the week in which symptoms began. The source is the situation room of the National Centre for Epidemiology, Prevention and Disease Control (CDC-MINSA), which publishes them once a week.'
              : 'Son los casos confirmados y probables que los establecimientos de salud notifican al Ministerio de Salud, contados en la semana en que empezaron los síntomas. La fuente es la sala situacional del Centro Nacional de Epidemiología, Prevención y Control de Enfermedades (CDC-MINSA), que los publica una vez por semana.'}
          </p>
          <p className="leading-relaxed mb-5" style={{ color: '#4A4E5C' }}>
            {isEn
              ? `Notifications keep arriving for several weeks, so the most recent weeks always look lower than they will end up, and a fall at the right edge of the chart is not yet a fall in the outbreak. Separately, ${nf(100 * M.probable_share_recent)}% of the cases of the last ${M.recent_weeks} weeks are still probable, waiting for a laboratory result. The colours of the map use fixed cuts chosen by Qhawarina to describe the data: they are not official alert levels.`
              : `Las notificaciones siguen llegando durante varias semanas, así que las semanas más recientes siempre se ven más bajas de lo que terminarán siendo, y una caída en el borde derecho del gráfico todavía no es una caída del brote. Aparte, ${nf(100 * M.probable_share_recent)}% de los casos de las últimas ${M.recent_weeks} semanas todavía son probables, a la espera de resultado de laboratorio. Los colores del mapa usan cortes fijos elegidos por Qhawarina para describir los datos: no son niveles oficiales de alerta.`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a href="/assets/data/dengue_map.json" download className="text-sm px-4 py-2 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
              {isEn ? 'Download the data' : 'Descargar los datos'}
            </a>
            <Link href="/estadisticas/el-nino" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
              {isEn ? 'Sea temperature (El Niño)' : 'Temperatura del mar (El Niño)'}
            </Link>
            <span className="text-xs px-3 py-1.5 rounded-full font-semibold" style={{ background: '#F3EEE6', color: INK, fontFamily: MONO }}>CDC-MINSA</span>
          </div>
        </section>
      </div>
    </div>
  );
}
