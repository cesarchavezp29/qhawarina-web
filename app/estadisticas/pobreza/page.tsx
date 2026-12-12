'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import LastUpdate from '../../components/stats/LastUpdate';
import CiteButton from '../../components/CiteButton';
import ShareButton from '../../components/ShareButton';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell, Legend,
} from 'recharts';
import { CHART_COLORS, CHART_DEFAULTS, tooltipContentStyle, axisTickStyle } from '../../lib/chartTheme';
// Official poverty rate of every year, as published by INEI (it is the series the households page shows).
import households from '../../../public/assets/data/peru_households.json';
import departments from '../../../public/assets/data/peru_departments.json';

const WATERMARK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Ctext transform='rotate(-45 150 150)' x='20' y='160' font-family='sans-serif' font-size='28' font-weight='700' letter-spacing='4' fill='%232D3142' opacity='0.018'%3EQHAWARINA%3C/text%3E%3C/svg%3E")`;

const AMBER = '#C65D3E';   // Qhawarina's estimates are terracotta on every page

// Known-good department names (JSON has double-UTF8 encoding bugs for some)
const DEPT_NAMES: Record<string, string> = {
  '01': 'Amazonas',    '02': 'Áncash',       '03': 'Apurímac',
  '04': 'Arequipa',   '05': 'Ayacucho',     '06': 'Cajamarca',
  '07': 'Callao',     '08': 'Cusco',        '09': 'Huancavelica',
  '10': 'Huánuco',    '11': 'Ica',          '12': 'Junín',
  '13': 'La Libertad','14': 'Lambayeque',   '15': 'Lima',
  '16': 'Loreto',     '17': 'Madre de Dios','18': 'Moquegua',
  '19': 'Pasco',      '20': 'Piura',        '21': 'Puno',
  '22': 'San Martín', '23': 'Tacna',        '24': 'Tumbes',
  '25': 'Ucayali',
};
function deptName(code: string, fallback: string): string {
  return DEPT_NAMES[code] ?? fallback;
}

interface PovertyData {
  metadata: {
    generated_at: string;
    target_year: number;
    last_official_enaho_year: number;
    departments: number;
    districts: number;
    model_type: string;
    training_window: string;
    methodology_note: string;
  };
  national: {
    poverty_rate: number;
    lower_bound: number;
    upper_bound: number;
    rmse_pp: number;
    unit: string;
  };
  departments: Array<{
    code: string;
    name: string;
    poverty_rate_2024: number;
    poverty_rate_2025_proyeccion: number;
    lower_bound: number;
    upper_bound: number;
    change_pp: number;
  }>;
  historical_series: Array<{
    year: number;
    official: number | null;
    nowcast: number | null;
    error: number | null;
  }>;
  backtest_metrics: {
    rmse: number;
    mae: number;
    r2: number;
    relative_rmse_vs_ar1: number;
  };
}

type SortKey = 'name' | 'poverty_rate_2024' | 'poverty_rate_2025_proyeccion' | 'change_pp';

export default function PobrezaPage() {
  const isEn = useLocale() === 'en';
  const [data, setData]       = useState<PovertyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('poverty_rate_2025_proyeccion');
  const [sortAsc, setSortAsc] = useState(false);
  const [methOpen, setMethOpen] = useState(false);

  useEffect(() => {
    fetch(`/assets/data/poverty_nowcast.json?v=${new Date().toISOString().slice(0, 13)}`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { setData(d); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, []);

  // ── All useMemo hooks BEFORE early returns ──────────────────────────────
  const historicalChartData = useMemo(() => {
    if (!data) return [];
    // Official bars: the INEI rate of every year that has one, including the latest. The model's own copy of the
    // official series stops a year earlier and differs from INEI's by up to a point and a half, so it is not drawn.
    const H = households as any;
    const official: Record<number, number> = Object.fromEntries((H.years as number[]).map((y, i) => [y, H.poverty[i]]));
    const backtest: Record<number, number | null> = Object.fromEntries(data.historical_series.map(h => [h.year, h.nowcast ?? null]));
    const target = data.metadata.target_year;
    const years = Array.from(new Set([...(H.years as number[]), ...data.historical_series.map(h => h.year), target])).sort((a, b) => a - b);
    const hist = years.map(year => ({
      year,
      official:   official[year] ?? null,
      nowcast_bt: year === target ? null : backtest[year] ?? null,
      nowcast_25: year === target ? data.national.poverty_rate : (null as number | null),
    }));
    return hist;
  }, [data]);

  const sortedDepts = useMemo(() => {
    if (!data) return [];
    return [...data.departments].sort((a, b) => {
      const va = a[sortKey] as string | number;
      const vb = b[sortKey] as string | number;
      if (typeof va === 'string') return sortAsc ? va.localeCompare(vb as string) : (vb as string).localeCompare(va);
      return sortAsc ? (va as number) - (vb as number) : (vb as number) - (va as number);
    });
  }, [data, sortKey, sortAsc]);

  const extremeDepts = useMemo(() => {
    if (!data || data.departments.length === 0) return null;
    const sorted = [...data.departments].sort((a, b) => b.poverty_rate_2025_proyeccion - a.poverty_rate_2025_proyeccion);
    return { highest: sorted[0], lowest: sorted[sorted.length - 1] };
  }, [data]);

  // Get 2024 official national rate from historical series
  const official2024 = useMemo(() => {
    if (!data) return null;
    const row = data.historical_series.find(h => h.year === data.metadata.last_official_enaho_year);
    return row?.official ?? null;
  }, [data]);

  // ── Early returns ───────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen py-10" style={{ backgroundColor: '#FAF8F4', backgroundImage: WATERMARK }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
        <div className="h-8 rounded w-1/3 mb-4" style={{ background: '#E8E4DF' }} />
        <div className="h-4 rounded w-1/2 mb-10" style={{ background: '#E8E4DF' }} />
        <div className="grid grid-cols-2 gap-4 mb-6">
          {[1,2].map(i => <div key={i} className="h-40 rounded-xl" style={{ background: '#E8E4DF' }} />)}
        </div>
        <div className="h-64 rounded-xl" style={{ background: '#E8E4DF' }} />
      </div>
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FAF8F4' }}>
      <p style={{ color: '#9B2226' }}>
        {isEn ? 'Error loading data.' : 'Error cargando datos.'}
        {' '}
        <button onClick={() => window.location.reload()} className="underline">
          {isEn ? 'Retry' : 'Reintentar'}
        </button>
      </p>
    </div>
  );

  // ── Derived values ──────────────────────────────────────────────────────
  const nat         = data.national;
  const _H = households as any;
  const officialSpan = `${_H.years[0]}–${_H.years[_H.years.length - 1]}`;
  const _ti = (_H.years as number[]).indexOf(data.metadata.target_year);
  const officialTarget: number | null = _ti >= 0 ? _H.poverty[_ti] : null;
  const officialPrev: number | null = _ti > 0 ? _H.poverty[_ti - 1] : null;
  const _D = departments as any;
  const deptYear: number = _D.metadata.year;
  const _nice: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
  const deptBars: { name: string; label: string; value: number }[] = (_D.departments as any[])
    .filter(d => d.values.poverty != null)
    .map(d => ({ name: d.name as string, label: _nice[d.name] ?? (d.name.charAt(0) + d.name.slice(1).toLowerCase()), value: d.values.poverty as number }))
    .sort((x, y) => y.value - x.value);
  const deptMax = Math.max(...deptBars.map(d => d.value), 1);
  const changePP    = official2024 != null ? nat.poverty_rate - official2024 : null;
  const changeColor = changePP == null ? '#8D99AE' : changePP < 0 ? '#2A9D8F' : changePP > 0 ? '#9B2226' : '#8D99AE';
  const ciHalf      = ((nat.upper_bound - nat.lower_bound) / 2).toFixed(1);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(key === 'name'); }
  };
  const sortIndicator = (k: SortKey) => sortKey !== k ? ' ↕' : sortAsc ? ' ↑' : ' ↓';

  const lastUpdated = (() => {
    try {
      return new Date(data.metadata.generated_at)
        .toLocaleDateString(isEn ? 'en-US' : 'es-PE', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch { return data.metadata.generated_at.slice(0, 10); }
  })();

  return (
    <div className="min-h-screen py-10" style={{ backgroundColor: '#FAF8F4', backgroundImage: WATERMARK }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Breadcrumb */}
        <nav className="text-sm mb-6" style={{ color: '#8D99AE' }}>
          <Link href="/estadisticas" className="hover:underline">
            {isEn ? 'Statistics' : 'Estadísticas'}
          </Link>
          {' / '}
          <span style={{ color: '#1a1a1a', fontWeight: 500 }}>
            {isEn ? 'Poverty' : 'Pobreza Monetaria'}
          </span>
        </nav>

        <div className="flex items-start justify-between flex-wrap gap-4 mb-1">
          <h1 className="text-3xl font-bold" style={{ color: '#1a1a1a' }}>
            {isEn ? 'Monetary Poverty' : 'Pobreza Monetaria'}
          </h1>
          <div className="flex gap-2 flex-shrink-0">
            <CiteButton indicator={isEn ? 'Poverty in Peru' : 'Pobreza en el Perú'} isEn={isEn} />
            <ShareButton
              title={`${isEn ? 'Poverty in Peru' : 'Pobreza en el Perú'} — Qhawarina`}
              text={
                isEn
                  ? `📊 Peru Poverty Nowcast ${data.metadata.target_year} | Qhawarina\nhttps://qhawarina.pe/estadisticas/pobreza`
                  : `📊 Nowcast pobreza Perú ${data.metadata.target_year} | Qhawarina\nhttps://qhawarina.pe/estadisticas/pobreza`
              }
            />
          </div>
        </div>
        <p className="text-sm mb-2" style={{ color: '#8D99AE' }}>
          {isEn
            ? `Nowcast ${data.metadata.target_year} · Model: ${data.metadata.model_type} · Training: ${data.metadata.training_window}`
            : `Nowcast ${data.metadata.target_year} · Modelo: ${data.metadata.model_type} · Entrenamiento: ${data.metadata.training_window}`}
        </p>
        <div className="mb-6">
          <LastUpdate date={lastUpdated} />
        </div>

        {/* ── Hero cards ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">

          {/* The official figure leads. Qhawarina's projection is shown for what it was: an estimate made before the survey came out. */}
          <div className="rounded-xl p-6 flex flex-col" style={{ background: '#FFFDFA', border: '1px solid #E4DED5' }}>
            {officialTarget != null ? (
              <>
                <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#5F605B' }}>
                  {isEn ? `Monetary poverty ${data.metadata.target_year} · official` : `Pobreza monetaria ${data.metadata.target_year} · cifra oficial`}
                </p>
                <p className="text-6xl font-bold leading-none mt-3 mb-2" style={{ color: '#2D3142' }}>
                  {officialTarget.toFixed(1).replace('.', isEn ? '.' : ',')}%
                </p>
                <p className="text-lg mb-1" style={{ color: '#2D3142' }}>
                  {isEn ? `About ${Math.round(100 / officialTarget) === 4 ? 'one in four' : `${officialTarget.toFixed(0)} in 100`} Peruvians live in poverty.`
                        : `${Math.round(100 / officialTarget) === 4 ? 'Uno de cada cuatro peruanos vive' : `${officialTarget.toFixed(0)} de cada 100 peruanos viven`} en situación de pobreza.`}
                </p>
                {officialPrev != null && (
                  <p className="text-base font-semibold mb-3" style={{ color: '#2D3142' }}>
                    {isEn ? `${Math.abs(officialTarget - officialPrev).toFixed(1)} points ${officialTarget < officialPrev ? 'less' : 'more'} than in ${data.metadata.target_year - 1} (${officialPrev.toFixed(1)}%).`
                          : `${Math.abs(officialTarget - officialPrev).toFixed(1).replace('.', ',')} puntos ${officialTarget < officialPrev ? 'menos' : 'más'} que en ${data.metadata.target_year - 1} (${officialPrev.toFixed(1).replace('.', ',')}%).`}
                  </p>
                )}
                <p className="text-sm mt-auto pt-3" style={{ borderTop: '1px solid #E4DED5', color: '#5F605B' }}>
                  {isEn ? `Source: INEI, ENAHO ${data.metadata.target_year}. Before the survey came out, Qhawarina had projected ${nat.poverty_rate.toFixed(1)}%: ${Math.abs(nat.poverty_rate - officialTarget).toFixed(1)} points ${nat.poverty_rate < officialTarget ? 'below' : 'above'} the official figure.`
                        : `Fuente: INEI, ENAHO ${data.metadata.target_year}. Antes de que saliera la encuesta, Qhawarina había proyectado ${nat.poverty_rate.toFixed(1).replace('.', ',')}%: ${Math.abs(nat.poverty_rate - officialTarget).toFixed(1).replace('.', ',')} puntos ${nat.poverty_rate < officialTarget ? 'por debajo' : 'por encima'} de la cifra oficial.`}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#5F605B' }}>
                  {isEn ? `Projected poverty ${data.metadata.target_year} · Qhawarina estimate` : `Pobreza proyectada ${data.metadata.target_year} · estimación de Qhawarina`}
                </p>
                <p className="text-6xl font-bold leading-none mt-3 mb-2" style={{ color: AMBER }}>{nat.poverty_rate.toFixed(1)}%</p>
                <p className="text-sm mt-auto pt-3" style={{ borderTop: '1px solid #E4DED5', color: '#5F605B' }}>
                  {isEn ? `It could be between ${nat.lower_bound.toFixed(1)}% and ${nat.upper_bound.toFixed(1)}%. It is not a measurement: the official figure comes from INEI's survey.`
                        : `Podría estar entre ${nat.lower_bound.toFixed(1)}% y ${nat.upper_bound.toFixed(1)}%. No es una medición: la cifra oficial sale de la encuesta del INEI.`}
                </p>
              </>
            )}
          </div>

          {/* Highest and lowest department, from the same survey as the bars below */}
          {deptBars.length > 1 && (
            <div className="flex flex-col gap-3">
              {[{ d: deptBars[0], es: 'Mayor pobreza', en: 'Highest poverty' }, { d: deptBars[deptBars.length - 1], es: 'Menor pobreza', en: 'Lowest poverty' }].map(x => (
                <div key={x.es} className="rounded-xl p-4 flex-1" style={{ background: '#FFFDFA', border: '1px solid #E4DED5' }}>
                  <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#5F605B' }}>{isEn ? x.en : x.es} · {deptYear}</p>
                  <p className="text-base font-semibold" style={{ color: '#2D3142' }}>{x.d.label}</p>
                  <p className="text-2xl font-bold" style={{ color: '#2D3142' }}>{x.d.value.toFixed(1).replace('.', isEn ? '.' : ',')}%</p>
                  <p className="text-xs mt-0.5" style={{ color: '#5F605B' }}>INEI, ENAHO {deptYear}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Historical chart ─────────────────────────────────────────────── */}
        <div className="rounded-xl p-6 mb-6" style={{ background: '#FFFCF7', border: '1px solid #E8E4DF' }}>
          <h2 className="text-base font-semibold mb-1" style={{ color: '#1a1a1a' }}>
            {isEn ? 'Historical Poverty Trend' : 'Evolución Histórica de la Pobreza Monetaria'}
          </h2>
          <p className="text-xs mb-4" style={{ color: '#8D99AE' }}>
            {isEn
              ? `Dark bars: INEI official rate, ${officialSpan}. Amber bar: Qhawarina's projection for ${data.metadata.target_year}${officialTarget != null ? `, which can now be compared with the official ${officialTarget.toFixed(1)}%` : ''}. Dashed line: what the model would have said in earlier years.`
              : `Barras oscuras: tasa oficial del INEI, ${officialSpan}. Barra ámbar: proyección de Qhawarina para ${data.metadata.target_year}${officialTarget != null ? `, que ya se puede comparar con el ${officialTarget.toFixed(1).replace('.', ',')}% oficial` : ''}. Línea punteada: lo que el modelo habría dicho en años anteriores.`}
          </p>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={historicalChartData} margin={{ top: 8, right: 20, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_DEFAULTS.gridStroke}
                strokeWidth={CHART_DEFAULTS.gridStrokeWidth} vertical={false} />
              <XAxis dataKey="year" tick={{ ...axisTickStyle, fontSize: 9 }}
                stroke={CHART_DEFAULTS.axisStroke} interval={0} angle={-45} textAnchor="end" height={44} />
              <YAxis tick={axisTickStyle} stroke={CHART_DEFAULTS.axisStroke}
                tickFormatter={(v: number) => `${v}%`} domain={[0, 65]} />
              <Tooltip contentStyle={tooltipContentStyle}
                formatter={(v: any) => [v != null ? `${Number(v).toFixed(1)}%` : '—']} />
              {/* Official bars 2004–2024 */}
              <Bar dataKey="official" name={isEn ? 'Official (INEI)' : 'Oficial (INEI)'}
                fill={CHART_COLORS.ink} radius={[2, 2, 0, 0]} />
              {/* 2025 nowcast bar */}
              <Bar dataKey="nowcast_25" name={isEn ? `Qhawarina estimate ${data.metadata.target_year}` : `Estimación de Qhawarina ${data.metadata.target_year}`}
                fill={AMBER} radius={[2, 2, 0, 0]} />
              {/* Backtest line 2012–2024 */}
              <Line type="monotone" dataKey="nowcast_bt"
                name={isEn ? 'What the model would have said' : 'Lo que el modelo habría dicho'}
                stroke={CHART_COLORS.teal} strokeWidth={1.5} strokeDasharray="4 2"
                dot={{ r: 2.5, fill: CHART_COLORS.teal, strokeWidth: 0 }}
                connectNulls={false} />
              <ReferenceLine
                x={data.metadata.target_year}
                stroke={AMBER} strokeDasharray="4 2"
                label={{ value: `${nat.poverty_rate.toFixed(1)}%`, position: 'insideTopLeft', fontSize: 10, fill: AMBER }}
              />
              <Legend wrapperStyle={{ fontSize: 10, fontFamily: CHART_DEFAULTS.axisFontFamily, paddingTop: 8 }} />
            </ComposedChart>
          </ResponsiveContainer>
          <p className="text-xs text-center mt-2" style={{ color: '#8D99AE' }}>
            {isEn
              ? `IC 95%: [${nat.lower_bound.toFixed(1)}% – ${nat.upper_bound.toFixed(1)}%]  ·  MAE histórico: ${data.backtest_metrics.mae.toFixed(2)} pp  ·  R²: ${data.backtest_metrics.r2.toFixed(2)}`
              : `IC 95%: [${nat.lower_bound.toFixed(1)}% – ${nat.upper_bound.toFixed(1)}%]  ·  MAE histórico: ${data.backtest_metrics.mae.toFixed(2)} pp  ·  R²: ${data.backtest_metrics.r2.toFixed(2)}`}
          </p>
        </div>

        {/* ── Departments: bars, not a table. The table is a download. ───────── */}
        <div className="rounded-xl p-6 mb-6" style={{ background: '#FFFDFA', border: '1px solid #E4DED5' }}>
          <h2 className="text-xl font-semibold mb-1" style={{ color: '#2D3142' }}>
            {isEn ? `Poverty by department, ${deptYear}` : `Pobreza por departamento, ${deptYear}`}
          </h2>
          <p className="text-sm mb-4" style={{ color: '#5F605B' }}>
            {isEn ? 'Share of people living in poverty. The dark line marks the country as a whole.' : 'Porcentaje de personas en situación de pobreza. La línea oscura marca el país en su conjunto.'}
          </p>
          <div className="relative">
            {deptBars.map(d => (
              <Link key={d.name} href="/estadisticas/departamentos" className="grid grid-cols-[8.5rem,1fr,3.5rem] items-center gap-3 py-1 text-sm hover:bg-[#FBF6EE]" title={isEn ? 'See the profile of this department' : 'Ver el perfil del departamento'}>
                <span className="truncate" style={{ color: '#2D3142' }}>{d.label}</span>
                <span className="relative h-4">
                  <span className="absolute left-0 top-0 bottom-0 rounded-r" style={{ width: `${(d.value / deptMax) * 100}%`, background: '#C9897A' }} />
                  {officialTarget != null && <span className="absolute top-[-2px] bottom-[-2px] w-[2px]" style={{ left: `${(officialTarget / deptMax) * 100}%`, background: '#2D3142' }} />}
                </span>
                <span className="text-right tabular-nums font-semibold" style={{ color: '#2D3142' }}>{d.value.toFixed(1).replace('.', isEn ? '.' : ',')}%</span>
              </Link>
            ))}
          </div>
          <p className="text-sm mt-4" style={{ color: '#5F605B' }}>
            {isEn
              ? `Source: INEI, ENAHO ${deptYear}, calculated from the microdata. In small departments the margin of error is wide, so small differences between neighbours do not mean much. `
              : `Fuente: INEI, ENAHO ${deptYear}, calculado sobre los microdatos. En los departamentos pequeños el margen de error es amplio, así que diferencias chicas entre vecinos no significan mucho. `}
            <a href="/assets/data/peru_departments.json" download className="font-semibold underline underline-offset-4" style={{ color: '#A9432B' }}>{isEn ? 'Download the table' : 'Descargar la tabla'}</a>
            {' · '}
            <Link href="/estadisticas/departamentos" className="font-semibold underline underline-offset-4" style={{ color: '#A9432B' }}>{isEn ? 'Explore each department' : 'Explorar cada departamento'}</Link>
          </p>
        </div>

        {/* ── How the projection did, in plain words ─────────────────────────── */}
        <p className="text-sm mb-6 px-1" style={{ color: '#5F605B' }}>
          {isEn
            ? `In earlier years Qhawarina's projection was off by ${data.backtest_metrics.mae.toFixed(1)} points on average. It is an estimate made from economic indicators before the survey comes out, not a measurement.`
            : `En años anteriores la proyección de Qhawarina se equivocó en ${data.backtest_metrics.mae.toFixed(1).replace('.', ',')} puntos en promedio. Es una estimación hecha con indicadores económicos antes de que salga la encuesta, no una medición.`}
        </p>

        {/* ── Methodology (collapsible) ──────────────────────────────────────── */}
        <div className="rounded-xl overflow-hidden mb-8" style={{ border: '1px solid #E8E4DF' }}>
          <button
            className="w-full flex items-center justify-between px-5 py-4 text-left transition-colors"
            style={{ background: '#FFFCF7' }}
            onClick={() => setMethOpen(o => !o)}>
            <span className="font-semibold" style={{ color: '#1a1a1a' }}>
              {isEn ? 'Methodology' : 'Metodología'}
            </span>
            <span style={{ color: '#8D99AE' }}>{methOpen ? '−' : '+'}</span>
          </button>
          {methOpen && (
            <div className="px-5 pb-5 pt-4 text-sm space-y-3"
              style={{ borderTop: '1px solid #E8E4DF', color: '#2D3142' }}>
              <p className="leading-relaxed" style={{ color: '#8D99AE' }}>
                {data.metadata.methodology_note}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: '#8D99AE' }}>
                    {isEn ? 'MODEL' : 'MODELO'}
                  </p>
                  <ul className="text-xs space-y-0.5" style={{ color: '#2D3142' }}>
                    <li>{data.metadata.model_type}</li>
                    <li>{isEn ? 'Training: ' : 'Entrenamiento: '}{data.metadata.training_window}</li>
                    <li>MAE = {data.backtest_metrics.mae.toFixed(2)} pp · RMSE = {data.backtest_metrics.rmse.toFixed(2)} pp</li>
                    <li>R² = {data.backtest_metrics.r2.toFixed(2)} · RMSE vs AR(1): {data.backtest_metrics.relative_rmse_vs_ar1.toFixed(3)}</li>
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: '#8D99AE' }}>
                    {isEn ? 'VARIABLES' : 'VARIABLES'}
                  </p>
                  <ul className="text-xs space-y-0.5" style={{ color: '#2D3142' }}>
                    <li>{isEn ? 'Electricity consumption' : 'Consumo eléctrico'}</li>
                    <li>{isEn ? 'Credit outstanding' : 'Crédito'}</li>
                    <li>{isEn ? 'Government capex & spending' : 'Capex y gasto público'}</li>
                    <li>{isEn ? 'Mining production' : 'Producción minera'}</li>
                    <li>{isEn ? 'Tax revenue (SUNAT)' : 'Recaudación tributaria (SUNAT)'}</li>
                    <li>{isEn ? 'Inflation (CPI)' : 'Inflación (IPC)'}</li>
                    <li>{isEn ? 'Monthly GDP index (BCRP)' : 'PBI mensual (BCRP)'}</li>
                  </ul>
                </div>
              </div>
              <div className="p-3 rounded-lg text-xs mt-2" style={{ background: '#FEF3C7', color: '#92400E' }}>
                <strong>{isEn ? 'Disclaimer: ' : 'Aviso: '}</strong>
                {isEn
                  ? "This figure is an estimate, not a direct poverty measurement. The official figure comes from INEI's ENAHO survey, published annually."
                  : 'Esta cifra es una estimación, no una medición directa de pobreza. La cifra oficial proviene de la ENAHO del INEI, publicada anualmente.'}
              </div>
            </div>
          )}
        </div>

        {/* ── Sub-page nav ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { href: '/estadisticas/pobreza/graficos',  labelEs: 'Evolución Temporal',    labelEn: 'Time Series',        descEs: 'Serie histórica anual',                 descEn: 'Annual historical series',      color: '#C65D3E' },
            { href: '/estadisticas/pobreza/mapas',     labelEs: 'Distribución Regional', labelEn: 'Regional Map',       descEs: 'Mapa coroplético departamental',         descEn: 'Departmental choropleth map',   color: '#2A9D8F' },
            { href: '/estadisticas/pobreza/distritos', labelEs: 'Explorador Distrital',  labelEn: 'District Explorer',  descEs: `~${data.metadata.districts.toLocaleString()} distritos`, descEn: `~${data.metadata.districts.toLocaleString()} districts`, color: '#8B7355' },
          ].map(card => (
            <Link key={card.href} href={card.href}>
              <div className="rounded-xl p-5 transition-all hover:shadow-sm cursor-pointer"
                style={{ background: '#FFFCF7', border: '1px solid #E8E4DF', borderLeft: `4px solid ${card.color}` }}>
                <h2 className="text-base font-bold mb-1" style={{ color: '#1a1a1a' }}>
                  {isEn ? card.labelEn : card.labelEs}
                </h2>
                <p className="text-sm" style={{ color: '#8D99AE' }}>
                  {isEn ? card.descEn : card.descEs}
                </p>
              </div>
            </Link>
          ))}
        </div>

        <div className="text-center">
          <Link href="/estadisticas/pobreza/metodologia"
            className="text-sm font-medium hover:underline" style={{ color: '#C65D3E' }}>
            {isEn ? 'View full methodology →' : 'Ver metodología completa →'}
          </Link>
        </div>

      </div>
    </div>
  );
}
