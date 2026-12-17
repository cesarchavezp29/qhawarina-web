'use client';

/* Water and sewerage bill of a home in every city served by a company regulated by Sunass (open data, monthly since
   2024, before IGV). Data: /assets/data/water_tariffs.json (build_water_web.py). */
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import MultiLineChart from '../../components/MultiLineChart';
import TopicIcon from '../../components/TopicIcon';
import PageSkeleton from '../../components/PageSkeleton';
import { num } from '../../lib/fmt';

interface Loc { eps: string; loc: string; dep: string | null; avg_m3: number | null; levels: Record<string, number | null>; bill10: (number | null)[]; bill15: (number | null)[]; bill20: (number | null)[] }
interface Dep { dep: string; latest: number; min: number; max: number; n: number }
interface Data { metadata: { levels: number[]; last_month: string; n_localities: number; n_companies: number }; months: string[]; national: (number | null)[]; departments: Dep[]; localities: Loc[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', SEA = '#3E6E8E', RULE = '#E8E4DF', PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AguaPage() {
  const en = useLocale() === 'en';
  const [d, setD] = useState<Data | null>(null);
  const [dep, setDep] = useState('Lima');
  const [loc, setLoc] = useState('');
  const [q, setQ] = useState(15);
  useEffect(() => { fetch('/assets/data/water_tariffs.json').then(r => r.json()).then(setD).catch(() => setD(null)); }, []);
  const median = (v: number[]) => { const a = [...v].sort((x, y) => x - y), m = a.length / 2; return a.length % 2 ? a[Math.floor(m)] : (a[m - 1] + a[m]) / 2; };
  const locs = useMemo(() => (d ? d.localities.filter(x => x.dep === dep && x.levels[String(q)] != null).sort((a, b) => (b.levels[String(q)] as number) - (a.levels[String(q)] as number)) : []), [d, dep, q]);
  if (!d) return <PageSkeleton cards={2} />;
  const S = (v: number) => `S/ ${num(en, v, 2)}`;
  const all = d.localities.filter(x => x.levels[String(q)] != null).map(x => ({ x, v: x.levels[String(q)] as number }));
  const lo = all.reduce((a, b) => (b.v < a.v ? b : a)), hi = all.reduce((a, b) => (b.v > a.v ? b : a));
  const deps = d.departments.map(x => { const v = all.filter(a => a.x.dep === x.dep).map(a => a.v); return v.length ? { ...x, latest: median(v), min: Math.min(...v), max: Math.max(...v) } : x; }).sort((a, b) => b.latest - a.latest);
  const top = Math.max(...deps.map(x => x.max)) * 1.05;
  const month = (m: string) => { const [y, k] = m.split('-').map(Number); return `${(en ? MON : MES)[k - 1]} ${y}`; };
  const lineKey = q === 10 ? 'bill10' : q === 20 ? 'bill20' : 'bill15';
  const lineQ = q === 10 || q === 20 ? q : 15;
  // by default the locality with the department's typical (median) bill, not the most expensive one
  const shown = loc ? locs.find(x => x.loc === loc) : locs[Math.floor((locs.length - 1) / 2)];
  const first = (v: (number | null)[]) => v.find(x => x != null) as number;
  const lastv = (v: (number | null)[]) => [...v].reverse().find(x => x != null) as number;
  const series = [
    ...(shown ? [{ key: 'loc', label: shown.loc, color: SEA, values: shown[lineKey] }] : []),
    ...(lineQ === 15 ? [{ key: 'pe', label: en ? 'Peru (companies)' : 'Perú (empresas)', color: INK, values: d.national }] : []),
  ];
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-6" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link> / {en ? 'Water' : 'Agua'}</nav>
        <p className="flex items-center gap-2.5 text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}><TopicIcon topic="tap" size={30} />{en ? 'Prices and inflation' : 'Precios e inflación'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2rem, 4.4vw, 3rem)', lineHeight: 1.1 }}>
          {en ? `A home using ${q} m³ of water a month pays from ${S(lo.v)} to ${S(hi.v)}, depending on its city`
              : `Una casa que usa ${q} m³ de agua al mes paga de ${S(lo.v)} a ${S(hi.v)}, según su ciudad`}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? `The lowest bill is in ${lo.x.loc} (${lo.x.eps}) and the highest in ${hi.x.loc} (${hi.x.eps}). Water and sewerage, ${d.metadata.n_localities} localities of the ${d.metadata.n_companies} companies regulated by Sunass, tariffs of ${month(d.months[d.months.length - 1])}.`
              : `El recibo más bajo está en ${lo.x.loc} (${lo.x.eps}) y el más alto en ${hi.x.loc} (${hi.x.eps}). Agua y desagüe en ${d.metadata.n_localities} localidades de las ${d.metadata.n_companies} empresas reguladas por Sunass, con las tarifas de ${month(d.months[d.months.length - 1])}.`}
        </p>
        <div className="flex flex-wrap items-center gap-2 mb-8" role="group" aria-label={en ? 'Monthly consumption' : 'Consumo al mes'}>
          <span className="text-sm font-semibold mr-1">{en ? 'Monthly consumption:' : 'Consumo al mes:'}</span>
          {d.metadata.levels.map(k => (
            <button key={k} onClick={() => setQ(k)} className="px-3 py-1.5 rounded-full text-sm font-semibold" style={{ background: q === k ? INK : 'transparent', color: q === k ? 'white' : INK, border: `1px solid ${q === k ? INK : RULE}` }}>{k} m³</button>
          ))}
          <span className="text-sm" style={{ color: SOFT }}>{en ? 'A home in Peru uses about 15 m³ a month.' : 'Una casa en el Perú usa unos 15 m³ al mes.'}</span>
        </div>

        <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{en ? 'Each department' : 'Cada departamento'}</h2>
        <p className="text-[15px] mb-4" style={{ color: SOFT }}>{en ? 'Point: median of its localities. Bar: cheapest to most expensive. Click to see it below.' : 'Punto: mediana de sus localidades. Barra: de la más barata a la más cara. Toca uno para verlo abajo.'}</p>
        <div className="mb-12" style={{ borderTop: `1px solid ${RULE}` }}>
          {deps.map(x => (
            <button key={x.dep} onClick={() => { setDep(x.dep); setLoc(''); }} className="w-full grid grid-cols-[8.5rem,1fr,5.5rem] items-center gap-3 py-2 text-left hover:bg-[#F2F6F8]"
              style={{ borderBottom: `1px solid ${RULE}`, background: x.dep === dep ? '#EAF1F5' : undefined }}>
              <span className="text-[15px] font-semibold truncate">{x.dep}</span>
              <span className="relative h-5">
                <span className="absolute top-1/2 -translate-y-1/2 h-2 rounded-full" style={{ left: `${(x.min / top) * 100}%`, width: `${Math.max(((x.max - x.min) / top) * 100, 0.6)}%`, background: SEA, opacity: 0.3 }} />
                <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full" style={{ left: `${(x.latest / top) * 100}%`, background: SEA }} />
              </span>
              <span className="text-right tabular-nums text-[15px]">{S(x.latest)}</span>
            </button>
          ))}
        </div>

        <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{en ? `How it changed: ${shown?.loc ?? dep}` : `Cómo cambió: ${shown?.loc ?? dep}`}</h2>
        <p className="text-[15px] mb-4" style={{ color: SOFT }}>
          {en ? `Monthly bill for ${lineQ} m³, water and sewerage, before IGV.` : `Recibo de ${lineQ} m³, agua y desagüe, sin IGV, mes a mes.`}
          {shown ? (en ? ` Since ${month(d.months[0])}: ${num(en, 100 * (lastv(shown[lineKey]) / first(shown[lineKey]) - 1), 1)}%.` : ` Desde ${month(d.months[0])}: ${num(en, 100 * (lastv(shown[lineKey]) / first(shown[lineKey]) - 1), 1)}%.`) : ''}
        </p>
        <label className="block text-sm font-semibold mb-3">{en ? 'Locality' : 'Localidad'}
          <select value={shown?.loc ?? ''} onChange={e => setLoc(e.target.value)} className="block w-full sm:w-96 mt-1 bg-transparent border border-stone-400 rounded-lg px-3 py-2">
            {locs.map(x => <option key={x.eps + x.loc} value={x.loc}>{x.loc} · {x.eps}</option>)}
          </select>
        </label>
        <div className="mb-12"><MultiLineChart id={`agua-${shown?.loc}-${lineQ}`} x={d.months.map(month)} en={en} dec={2} pre="S/ " series={series} /></div>

        <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{en ? `Localities of ${dep}` : `Localidades de ${dep}`}</h2>
        <div className="mb-10" style={{ borderTop: `1px solid ${RULE}` }}>
          {locs.map(x => (
            <button key={x.eps + x.loc} onClick={() => setLoc(x.loc)} className="w-full flex items-baseline justify-between gap-3 py-2 text-left hover:bg-[#F2F6F8]" style={{ borderBottom: `1px solid ${RULE}`, background: x.loc === shown?.loc ? '#EAF1F5' : undefined }}>
              <span className="text-[15px]">{x.loc} <span style={{ color: SOFT }}>· {x.eps}</span></span>
              <span className="tabular-nums text-[15px]">{S(x.levels[String(q)] as number)}{x.avg_m3 ? <span style={{ color: SOFT }}> · {en ? 'uses' : 'consume'} {num(en, x.avg_m3, 1)} m³</span> : null}</span>
            </button>
          ))}
        </div>

        <div className="max-w-3xl text-[14px] leading-relaxed" style={{ color: SOFT, background: PAPER, border: `1px solid ${RULE}`, borderRadius: 14, padding: '16px 20px' }}>
          {en ? 'Bill before IGV: fixed charge plus each consumption range at its price for drinking water and sewerage, residential category. "Uses" is the average consumption of each locality. The Peru line is the median of the companies, so that Lima\'s many districts count as one. Source: Sunass, tariff structures of the regulated water companies (open data), read every week by Qhawarina.'
              : 'Recibo sin IGV: cargo fijo más cada tramo de consumo a su precio de agua potable y de desagüe, categoría doméstica. "Consume" es el consumo promedio de cada localidad. La línea del Perú es la mediana de las empresas, para que los muchos distritos de Lima cuenten como una sola. Fuente: Sunass, estructuras tarifarias de las empresas de agua reguladas (datos abiertos), leídas cada semana por Qhawarina.'}
          {' '}<a href="/assets/data/water_tariffs.json" className="underline" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </div>
      </div>
    </div>
  );
}
