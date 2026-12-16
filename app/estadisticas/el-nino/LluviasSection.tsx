'use client';

import { useEffect, useMemo, useState } from 'react';
import { num } from '../../lib/fmt';

/* Rainfall by department against its normal. Data: scripts/build_rainfall_departments.py in the data repository
   (CHIRPS version 3, satellite plus rain gauges; normal = 1991-2020 average of the same month). Where it barely rains in those
   months (normal under 10 mm a month: a few millimetres more or less would read as +50%) a percentage would be meaningless, so those departments are shown in grey with
   their millimetres. Within 15% of the normal counts as normal. */
interface Dep { code: string; name: string; rain: (number | null)[]; normal: number[] }
interface Data { metadata: { last_month: string }; months: string[]; departments: Dep[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DRY = '#EFE9DF';
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W, py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const NICE: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();
// wetter than normal: teal, drier: terracotta, normal: pale
const WET = '#2E7D4F', WET2 = '#9CC79A', DRY2 = '#DEBE8C', DRYX = '#96622D';   // the palette of the rain film
const shade = (p: number) => p <= -60 ? DRYX : p < -15 ? DRY2 : p <= 15 ? '#F3EFE8' : p < 60 ? WET2 : WET;

export default function LluviasSection({ en }: { en: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [span, setSpan] = useState<1 | 3>(3);
  const [picked, setPicked] = useState('PIURA');
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    fetch('/assets/data/rainfall_departments.json').then(r => r.json()).then(setData).catch(() => setData(null));
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => setShapes(fc.features.map((ft: any) => {
      const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
      return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
    }))).catch(() => setShapes([]));
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const n = data.months.length;
    return data.departments.map(d => {
      const idx = Array.from({ length: span }, (_, i) => n - 1 - i);
      const mm = idx.reduce((s, i) => s + (d.rain[i] ?? NaN), 0), norm = idx.reduce((s, i) => s + d.normal[i], 0);
      const dry = norm < 10 * span;
      // where it barely rains a percentage means little, but a downpour still counts: more than 10 mm a month above normal
      const extra = dry && isFinite(mm) && mm - norm > 10 * span;
      return { d, mm, norm, dry, extra, pct: dry || !isFinite(mm) ? null : Math.round(100 * (mm / norm - 1)) };   // rounded as shown, so +15% reads as normal
    });
  }, [data, span]);
  if (!data || !rows.length) return null;

  const by = Object.fromEntries(rows.map(r => [r.d.name, r]));
  const last = data.metadata.last_month;
  const month = (ym: string) => `${(en ? MON : MES)[Number(ym.slice(5)) - 1]}${en ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const first = data.months[data.months.length - span];
  const period = span === 1 ? month(last) : (en ? `${month(first)} to ${month(last)}` : `${month(first).replace(/ de \d+$/, '')} a ${month(last)}`);
  const ranked = rows.filter(r => r.pct != null).sort((a, b) => (b.pct as number) - (a.pct as number));
  const extras = rows.filter(r => r.extra);
  const extraTxt = extras.map(r => `${nice(r.d.name)} (${num(en, r.mm, 0)} mm ${en ? 'against' : 'frente a'} ${num(en, r.norm, 0)})`).join(', ');
  const wet = ranked.filter(r => (r.pct as number) > 15).length + extras.length, dryN = ranked.filter(r => (r.pct as number) < -15).length;
  const pmax = Math.max(...ranked.map(r => Math.abs(r.pct as number)), 20);
  const sgn = (v: number) => `${v < 0 ? '−' : '+'}${num(en, Math.abs(v), 0)}%`;
  const shown = by[hover ?? picked];
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const label = (r: typeof rows[number]) => r.pct == null ? (en ? `${num(en, r.mm, 0)} mm, it barely rains in these months` : `${num(en, r.mm, 0)} mm, en estos meses casi no llueve`) : `${num(en, r.mm, 0)} mm, ${sgn(r.pct)} ${en ? 'against normal' : 'frente a lo normal'}`;

  /* one department: the last 24 months against the normal of each month */
  const sel = by[picked]?.d;
  const K = 24, n = data.months.length, ms = data.months.slice(n - K);
  const rain = sel ? sel.rain.slice(n - K) : [], normal = sel ? sel.normal.slice(n - K) : [];
  const ymax = Math.max(...rain.map(v => v ?? 0), ...normal, 10) * 1.1;
  const W = 820, H = 250, L = 40, R = 10, T = 14, B = 30, bw = (W - L - R) / K;
  const sy = (v: number) => T + (1 - v / ymax) * (H - T - B);
  const step = ymax > 400 ? 200 : ymax > 200 ? 100 : ymax > 80 ? 50 : 20;

  return (
    <section className="mb-10 pt-8" style={{ borderTop: `1px solid ${RULE}` }}>
      <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>
        {wet + dryN === 0
          ? (en ? `Rain was close to normal everywhere in ${period}` : `La lluvia estuvo cerca de lo normal en todo el país en ${period}`)
          : wet === 0
          ? (en ? `Rain was below normal in ${dryN} ${dryN === 1 ? 'department' : 'departments'} and above in none (${period})` : `Llovió menos de lo normal en ${dryN} ${dryN === 1 ? 'departamento' : 'departamentos'} y en ninguno llovió más (${period})`)
          : dryN === 0
          ? (en ? `Rain was above normal in ${wet} ${wet === 1 ? 'department' : 'departments'} and below in none (${period})` : `Llovió más de lo normal en ${wet} ${wet === 1 ? 'departamento' : 'departamentos'} y en ninguno llovió menos (${period})`)
          : (en ? `Rain was above normal in ${wet} ${wet === 1 ? 'department' : 'departments'} and below in ${dryN} (${period})` : `Llovió más de lo normal en ${wet} ${wet === 1 ? 'departamento' : 'departamentos'} y menos en ${dryN} (${period})`)}
      </h2>
      <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
        {en
          ? 'Rain in each department against the average of the same months from 1991 to 2020. Within 15% either way counts as normal. Where it barely rains in these months, as on much of the coast outside summer, there is no percentage.'
          : 'La lluvia de cada departamento frente al promedio de los mismos meses entre 1991 y 2020. Hasta 15% por encima o por debajo cuenta como normal. Donde en estos meses casi no llueve, como en buena parte de la costa fuera del verano, no hay porcentaje.'}
        {extras.length > 0 && (en
          ? ` Where it barely rains it still counts as above normal when it rains more than 10 mm a month over the usual: ${extraTxt}.`
          : ` Donde casi no llueve, igual cuenta como más de lo normal si llueve más de 10 mm al mes por encima de lo habitual: ${extraTxt}.`)}
      </p>
      <div className="flex flex-wrap gap-2 mb-5" role="group">
        <button onClick={() => setSpan(3)} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(span === 3)}>{en ? 'Last three months' : 'Últimos tres meses'}</button>
        <button onClick={() => setSpan(1)} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(span === 1)}>{en ? 'Last month' : 'Último mes'}</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,380px),1fr] gap-10 mb-8">
        <div>
          <div className="flex items-baseline justify-between mb-1 gap-2">
            <span className="text-[14px] font-bold shrink-0" style={{ color: TERRA }}>qhawarina.pe</span>
            <span className="text-[13px] text-right" style={{ color: SOFT }}>{shown && <><b style={{ color: INK }}>{nice(shown.d.name)}</b> · {label(shown)}</>}</span>
          </div>
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? 'Map of rainfall against normal by department' : 'Mapa de la lluvia frente a lo normal por departamento'} onMouseLeave={() => setHover(null)}>
            {shapes.map(s => { const r = by[s.name]; return <path key={s.name} d={s.d} fill={!r ? '#EFECE6' : r.extra ? shade(100) : r.pct == null ? DRY : shade(r.pct)} stroke="#FAF8F4" strokeWidth="1" style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(s.name)} onClick={() => r && setPicked(s.name)} />; })}
            {shapes.filter(s => s.name === picked || s.name === hover).map(s => <path key={`o-${s.name}`} d={s.d} fill="none" stroke={INK} strokeWidth="2" pointerEvents="none" />)}
          </svg>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[13px]" style={{ color: SOFT }}>
            {[[WET, en ? 'Much more' : 'Mucho más'], [WET2, en ? 'More' : 'Más'], ['#F3EFE8', en ? 'Normal' : 'Normal'], [DRY2, en ? 'Less' : 'Menos'], [DRYX, en ? 'Much less' : 'Mucho menos'], [DRY, en ? 'Barely rains' : 'Casi no llueve']].map(([c, t]) => (
              <span key={t} className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: c, border: '1px solid #DDD6CB' }} />{t}</span>
            ))}
          </div>
        </div>
        <div>
          {ranked.map(r => {
            const v = r.pct as number, w = (Math.abs(v) / pmax) * 40;
            return (
              <button key={r.d.code} onClick={() => setPicked(r.d.name)} onMouseEnter={() => setHover(r.d.name)} onMouseLeave={() => setHover(null)} className="w-full grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: r.d.name === picked ? '#F3EEE6' : 'transparent' }}>
                <span className="text-[14px] truncate" style={{ fontWeight: r.d.name === picked ? 700 : 400 }}>{nice(r.d.name)}</span>
                <span className="relative block h-5">
                  <span className="absolute top-0 bottom-0" style={{ left: `${50 - (15 / pmax) * 40}%`, width: `${(15 / pmax) * 80}%`, background: '#EFE9DF' }} />
                  <span className="absolute top-0 bottom-0" style={{ left: '50%', width: 1, background: INK, opacity: 0.45 }} />
                  <span className="absolute top-[3px] h-3.5" style={{ [v < 0 ? 'right' : 'left']: '50%', width: `${w}%`, minWidth: 2, background: Math.abs(v) <= 15 ? '#B9B3A8' : v < 0 ? DRYX : WET, borderRadius: v < 0 ? '4px 0 0 4px' : '0 4px 4px 0' }} />
                  <span className="absolute top-0 text-[14px] tabular-nums font-bold" style={v < 0 ? { right: `calc(50% + ${w}% + 6px)` } : { left: `calc(50% + ${w}% + 6px)` }}>{sgn(v)}</span>
                </span>
              </button>
            );
          })}
          {rows.some(r => r.pct == null) && (
            <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Where it barely rains in these months, in millimetres against normal: ' : 'Donde casi no llueve en estos meses, en milímetros frente a lo normal: '}{rows.filter(r => r.pct == null).map(r => `${nice(r.d.name)} ${num(en, r.mm, 0)} (${num(en, r.norm, 0)})`).join(', ')}.</p>
          )}
        </div>
      </div>

      {sel && (
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h3 className="text-[17px] font-bold">{en ? `${nice(sel.name)}, month by month` : `${nice(sel.name)}, mes a mes`}</h3>
            <select value={picked} onChange={e => setPicked(e.target.value)} aria-label={en ? 'Department' : 'Departamento'} className="px-3 py-1.5 rounded-lg bg-white text-[15px]" style={{ border: `1px solid ${RULE}` }}>
              {[...data.departments].sort((a, b) => nice(a.name).localeCompare(nice(b.name), 'es')).map(d => <option key={d.code} value={d.name}>{nice(d.name)}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-1 text-[14px]">
            <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: WET }} />{en ? 'Rained more than normal' : 'Llovió más de lo normal'}</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: '#B9B3A8' }} />Normal</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: DRYX }} />{en ? 'Rained less' : 'Llovió menos'}</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-0 border-t-2 border-dashed" style={{ borderColor: INK }} />{en ? 'Normal for that month' : 'Lo normal para ese mes'}</span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ maxWidth: W }} role="img" aria-label={en ? 'Monthly rain against normal' : 'Lluvia mensual frente a lo normal'}>
            {Array.from({ length: Math.floor(ymax / step) + 1 }, (_, i) => i * step).map(v => <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke={INK} strokeOpacity={v === 0 ? 0.45 : 0.09} /><text x={L - 6} y={sy(v) + 4} fontSize="12" fill={SOFT} textAnchor="end">{num(en, v, 0)}</text></g>)}
            {rain.map((v, i) => {
              if (v == null) return null;
              // colour says how the month compared with its normal; months that normally barely rain stay grey
              const p = normal[i] < 10 ? 0 : 100 * (v / normal[i] - 1);
              const c = p > 15 ? WET : p < -15 ? DRYX : '#B9B3A8';
              return <rect key={i} x={L + i * bw + bw * 0.16} width={bw * 0.68} y={sy(v)} height={Math.max(sy(0) - sy(v), 0.5)} fill={c} rx="3"><title>{`${month(ms[i])}: ${num(en, v, 0)} mm (normal ${num(en, normal[i], 0)} mm)`}</title></rect>;
            })}
            <path d={normal.map((v, i) => `${i ? 'L' : 'M'}${(L + i * bw + bw / 2).toFixed(1)},${sy(v).toFixed(1)}`).join('')} fill="none" stroke={INK} strokeWidth="2" strokeDasharray="5 4" />
            <text x={L + 4} y={T + 4} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
            {ms.map((m, i) => m.endsWith('-01') || i === 0 ? <text key={m} x={L + i * bw + bw / 2} y={H - 10} fontSize="12" fill={SOFT} textAnchor="middle">{en ? `${MON[Number(m.slice(5)) - 1].slice(0, 3)} ${m.slice(0, 4)}` : `${MES[Number(m.slice(5)) - 1].slice(0, 3)} ${m.slice(0, 4)}`}</text> : null)}
          </svg>
          <p className="text-[13px] mt-1 max-w-3xl" style={{ color: SOFT }}>
            {en ? 'Millimetres of rain in the month, averaged over the whole department. ' : 'Milímetros de lluvia en el mes, promedio de todo el departamento. '}
            {en ? 'Source: CHIRPS version 3 (Climate Hazards Center, University of California Santa Barbara), which combines satellite readings and rain gauges; the latest months are revised for some weeks. Compared with SENAMHI\u2019s PISCOp grid for Peru, it is the closer of the two CHIRPS versions in most departments. On the low southern coast (Ica, Arequipa, Moquegua, Tacna) the satellite still reads more rain than falls, because of clouds that do not rain: there, a few millimetres are not a downpour. ' :'Fuente: CHIRPS versión 3 (Climate Hazards Center, Universidad de California en Santa Bárbara), que combina satélite y pluviómetros; los últimos meses se revisan durante algunas semanas. Comparada con la grilla PISCOp del SENAMHI para el Perú, es la más cercana de las dos versiones de CHIRPS en la mayoría de departamentos. En la costa baja del sur (Ica, Arequipa, Moquegua, Tacna) el satélite todavía lee más lluvia de la que cae, por nubes que no llueven: ahí, unos pocos milímetros no son un aguacero. '}
            <a href="/assets/data/rainfall_departments.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
          </p>
        </div>
      )}
    </section>
  );
}
