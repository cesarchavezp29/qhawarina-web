'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

type Key = 'gdp' | 'electricity' | 'credit' | 'tax';
type Dept = { name: string } & Partial<Record<Key, Record<string, number>>>;
interface Data { metadata: { last: Record<Key, string> }; departments: Dept[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* Growth can be negative: two hues around a neutral middle. Green falls, terracotta rises. Same cuts for every indicator. */
const CUTS = [-3, 0, 3, 8];
const SHADES = ['#1F776C', '#A9D3CC', '#EFE9DF', '#E8B79F', '#C65D3E'];
const shade = (v: number) => SHADES[CUTS.filter(c => v >= c).length];
const MAP_W = 420, MAP_H = 600, LON0 = -81.6, LON1 = -68.4, LAT0 = 0.2, LAT1 = -18.6;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * MAP_W, py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * MAP_H;
const NICE: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();
const IND: { key: Key; es: string; en: string; whatEs: string; whatEn: string }[] = [
  { key: 'gdp', es: 'Crecimiento de la economía', en: 'Economic growth', whatEs: 'Cuánto creció la producción del departamento en el año, descontada la inflación. Cifra oficial del INEI, que sale una vez al año.', whatEn: 'How much the department’s output grew in the year, net of inflation. Official INEI figure, published once a year.' },
  { key: 'electricity', es: 'Producción de electricidad', en: 'Electricity production', whatEs: 'Electricidad producida en los últimos tres meses frente a los mismos tres meses un año antes. Salta mucho cuando una central entra o sale de operación.', whatEn: 'Electricity produced in the last three months against the same three months a year before. It jumps when a plant starts or stops operating.' },
  { key: 'credit', es: 'Crédito', en: 'Credit', whatEs: 'Préstamos vigentes a empresas y personas frente a un año antes, en soles sin descontar la inflación.', whatEn: 'Outstanding loans to firms and people against a year before, in soles not adjusted for inflation.' },
  { key: 'tax', es: 'Recaudación de impuestos', en: 'Tax collection', whatEs: 'Impuestos recaudados en los últimos doce meses frente a los doce anteriores, en soles sin descontar la inflación.', whatEn: 'Taxes collected in the last twelve months against the previous twelve, in soles not adjusted for inflation.' },
];

export default function ActividadView({ data, en }: { data: Data; en: boolean }) {
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  const [key, setKey] = useState<Key>('gdp');
  const [picked, setPicked] = useState('LIMA');
  const [hover, setHover] = useState<string | null>(null);
  const periods = useMemo(() => [...new Set(data.departments.flatMap(d => Object.keys(d[key] ?? {})))].sort(), [data, key]);
  const [i, setI] = useState(-1);                      // -1 = the latest period of the chosen indicator
  useEffect(() => { setI(-1); }, [key]);
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(fc => setShapes(fc.features.map((ft: any) => {
      const polys: [number, number][][][] = ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
      return { name: ft.properties.NOMBDEP as string, d: polys.map(p => p[0].map((c, k) => `${k ? 'L' : 'M'}${px(c[0]).toFixed(1)},${py(c[1]).toFixed(1)}`).join('') + 'Z').join('') };
    }))).catch(() => setShapes([]));
  }, []);

  const idx = i < 0 ? periods.length - 1 : Math.min(i, periods.length - 1);
  const p = periods[idx], lastP = periods[periods.length - 1];
  const ind = IND.find(x => x.key === key)!;
  const by = useMemo(() => Object.fromEntries(data.departments.map(d => [d.name, d])), [data]);
  const label = (s: string) => s.length === 4 ? s : `${(en ? MON : MES)[Number(s.slice(5)) - 1]}${en ? ' ' : ' de '}${s.slice(0, 4)}`;
  const n = (v: number) => num(en, Math.abs(v), 1);
  const signed = (v: number) => `${v < 0 && Number(Math.abs(v).toFixed(1)) > 0 ? '−' : v > 0 ? '+' : ''}${n(v)}%`;
  const order = useMemo(() => data.departments.filter(d => d[key]?.[lastP] != null).sort((a, b) => (b[key]![lastP]) - (a[key]![lastP])), [data, key, lastP]);
  const top = order[0], low = order[order.length - 1];
  const max = Math.min(Math.max(...order.map(d => Math.abs(d[key]?.[p] ?? 0)), 1), 40);
  const cur = by[picked];
  const shown = by[hover ?? picked];
  const line = useMemo(() => Object.entries(cur?.[key] ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ d, v })), [cur, key]);
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href="/estadisticas/pbi" className="hover:underline">{en ? 'GDP' : 'PBI'}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'The economy, department by department' : 'La economía, departamento por departamento'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {top && (en ? `${ind.en}: ${nice(top.name)} leads with ${signed(top[key]![lastP])}` : `${ind.es}: ${nice(top.name)} va primero con ${signed(top[key]![lastP])}`)}
        </h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {low && (en ? `Last: ${nice(low.name)}, ${signed(low[key]![lastP])}. ` : `Al final: ${nice(low.name)}, ${signed(low[key]![lastP])}. `)}
          {en ? ind.whatEn : ind.whatEs} {en ? `Latest figure: ${label(lastP)}.` : `Último dato: ${label(lastP)}.`}
        </p>

        <div className="flex flex-wrap gap-2 mb-6" role="group">
          {IND.map(x => <button key={x.key} onClick={() => setKey(x.key)} aria-pressed={key === x.key} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(key === x.key)}>{en ? x.en : x.es}</button>)}
        </div>

        <section className="mb-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-3">
            <p style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1 }}>{label(p).replace(/^./, c => c.toUpperCase())}</p>
            <div className="flex-1 min-w-[260px] max-w-[520px]">
              <input type="range" min={0} max={periods.length - 1} value={idx} aria-label={en ? 'Period' : 'Periodo'} className="w-full" style={{ accentColor: TERRA }} onChange={e => setI(Number(e.target.value))} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>{label(periods[0] ?? '')}</span><span>{en ? 'Move to see another date' : 'Mueve para ver otra fecha'}</span><span>{label(lastP ?? '')}</span></div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,420px),1fr] gap-10">
            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
                <span className="text-[14px]" style={{ color: SOFT }}>{shown && <><b style={{ color: INK }}>{nice(shown.name)}</b> · {shown[key]?.[p] != null ? signed(shown[key]![p]) : (en ? 'no figure' : 'sin dato')}</>}</span>
              </div>
              <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto" role="img" aria-label={en ? `Map: ${ind.en}, ${label(p)}` : `Mapa: ${ind.es}, ${label(p)}`} onMouseLeave={() => setHover(null)}>
                {shapes.map(s => {
                  const v = by[s.name]?.[key]?.[p];
                  return <path key={s.name} d={s.d} fill={v != null ? shade(v) : '#F7F4EE'} stroke="#FAF8F4" strokeWidth="1" style={{ cursor: 'pointer', transition: 'fill 300ms' }}
                    onMouseEnter={() => setHover(s.name)} onClick={() => by[s.name] && setPicked(s.name)} />;
                })}
                {shapes.filter(s => s.name === picked || s.name === hover).map(s => <path key={`o-${s.name}`} d={s.d} fill="none" stroke={INK} strokeWidth="2" pointerEvents="none" />)}
              </svg>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[13px]" style={{ color: SOFT }}>
                {SHADES.map((c, k) => (
                  <span key={c} className="flex items-center gap-1.5">
                    <span className="inline-block w-4 h-4 rounded-sm" style={{ background: c, border: `1px solid ${RULE}` }} />
                    {k === 0 ? (en ? `falls more than ${-CUTS[0]}%` : `cae más de ${-CUTS[0]}%`) : k === 1 ? (en ? 'falls' : 'cae') : k === 2 ? (en ? `up to +${CUTS[2]}%` : `hasta +${CUTS[2]}%`) : k === 3 ? `+${CUTS[2]} ${en ? 'to' : 'a'} +${CUTS[3]}%` : (en ? `more than +${CUTS[3]}%` : `más de +${CUTS[3]}%`)}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-[16px] font-bold mb-2">{en ? `${ind.en}, ${label(p)}: change against a year before` : `${ind.es}, ${label(p)}: cambio frente a un año antes`}</h2>
              {order.map(d => {
                const v = d[key]?.[p];
                return (
                  <button key={d.name} onClick={() => setPicked(d.name)} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)}
                    className="w-full grid grid-cols-[minmax(0,118px),1fr] items-center gap-3 py-[3px] text-left" style={{ background: d.name === picked ? '#F3EEE6' : 'transparent' }}>
                    <span className="text-[14px] truncate" style={{ fontWeight: d.name === picked ? 700 : 400 }}>{nice(d.name)}</span>
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 rounded-r" style={{ width: `${(Math.min(Math.abs(v ?? 0), max) / max) * 78}%`, minWidth: 2, background: v == null ? RULE : v < 0 ? TEAL : TERRA, transition: 'width 300ms, background 300ms' }} />
                      <span className="text-[14px] tabular-nums font-bold">{v != null ? signed(v) : '—'}</span>
                    </span>
                  </button>
                );
              })}
              <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? `Fixed order: from highest to lowest in ${label(lastP)}. Green: falls.${order.some(d => Math.abs(d[key]?.[p] ?? 0) > max) ? ` Bars stop at ${num(en, max, 0)}%.` : ''}` : `Orden fijo: de mayor a menor en ${label(lastP)}. Verde: caídas.${order.some(d => Math.abs(d[key]?.[p] ?? 0) > max) ? ` Las barras se detienen en ${num(en, max, 0)}%.` : ''}`}</p>
            </div>
          </div>
        </section>

        {cur && line.length > 1 && (
          <section className="mb-12">
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{nice(cur.name)}: {en ? ind.en.toLowerCase() : ind.es.toLowerCase()}</h2>
            <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{en ? 'Change against a year before, period by period.' : 'Cambio frente a un año antes, periodo a periodo.'}</p>
            <LiveChart id={`act-${key}-${cur.name}`} points={line} en={en} dec={1} suf="%" height={300} color={INK} ranges={false}
              cite={{ what: `${nice(cur.name)}, ${(en ? ind.en : ind.es).toLowerCase()} ${en ? 'against a year before' : 'frente a un año antes'}`, source: key === 'gdp' ? 'INEI' : (en ? 'BCRP, by department' : 'BCRP, por departamento') }} />
          </section>
        )}

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Sources: INEI (output by department) and Central Reserve Bank (electricity, credit and tax collection by department). Official figures; Qhawarina only computes the change against a year before. ' : 'Fuentes: INEI (producción por departamento) y Banco Central de Reserva (electricidad, crédito y recaudación por departamento). Son cifras oficiales; Qhawarina solo calcula el cambio frente a un año antes. '}
          <a href="/assets/data/department_activity.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
