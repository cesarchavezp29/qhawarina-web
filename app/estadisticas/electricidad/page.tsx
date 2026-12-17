'use client';

/* Electricity bill of a home that uses 100 kWh a month, in every electric system of Peru (Osinergmin tariff sheets,
   BT5B residential tariff, before IGV). Data: /assets/data/electricity_tariffs.json (build_electricity_web.py). */
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import MultiLineChart from '../../components/MultiLineChart';
import TopicIcon from '../../components/TopicIcon';
import PageSkeleton from '../../components/PageSkeleton';
import { num } from '../../lib/fmt';

interface Sys { dep: string; sys: string; bill: (number | null)[]; kwh: (number | null)[]; last_sheet: string; levels: Record<string, number>; b30?: (number | null)[]; b300?: (number | null)[] }
interface Dep { dep: string; capital?: string | null; bill: (number | null)[]; latest: number; min: number; max: number; n: number }
interface Data { metadata: { kwh: number; levels?: number[]; first_month: string; last_month: string; latest_sheet: string; n_systems: number }; months: string[]; national: (number | null)[]; capitals_median?: (number | null)[]; departments: Dep[]; systems: Sys[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#2A9D8F', RULE = '#E8E4DF', PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const COMPANY: Record<string, string> = { 'LIMA NORTE': 'Pluz, ex Edelnor', 'LIMA SUR': 'Luz del Sur' };
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ElectricidadPage() {
  const en = useLocale() === 'en';
  const [d, setD] = useState<Data | null>(null);
  const [dep, setDep] = useState<string>('Lima');
  const [sys, setSys] = useState<string>('');
  const [q, setQ] = useState<number>(100);
  useEffect(() => { fetch('/assets/data/electricity_tariffs.json').then(r => r.json()).then(setD).catch(() => setD(null)); }, []);
  const last = (v: (number | null)[]) => { for (let i = v.length - 1; i >= 0; i--) if (v[i] != null) return v[i] as number; return null; };
  const systems = useMemo(() => (d ? d.systems.filter(s => s.dep === dep).map(s => ({ ...s, now: s.levels?.[String(q)] ?? last(s.bill) })).filter(s => s.now != null).sort((a, b) => (b.now as number) - (a.now as number)) : []), [d, dep, q]);
  if (!d) return <PageSkeleton cards={2} />;
  const S = (v: number) => `S/ ${num(en, v, 2)}`;
  const all = d.systems.map(s => ({ s, v: s.levels?.[String(q)] ?? null })).filter(x => x.v != null) as { s: Sys; v: number }[];
  const median = (v: number[]) => { const a = [...v].sort((x, y) => x - y), m = a.length / 2; return a.length % 2 ? a[Math.floor(m)] : (a[m - 1] + a[m]) / 2; };
  const lo = all.reduce((a, b) => (b.v < a.v ? b : a)), hi = all.reduce((a, b) => (b.v > a.v ? b : a));
  const deps = d.departments.filter(x => x.n > 0).map(x => { const v = all.filter(a => a.s.dep === x.dep).map(a => a.v); return v.length ? { ...x, latest: median(v), min: Math.min(...v), max: Math.max(...v) } : x; }).sort((a, b) => b.latest - a.latest);
  const top = Math.max(...deps.map(x => x.max)) * 1.05;
  const month = (m: string) => { const [y, k] = m.split('-').map(Number); return `${(en ? MON : MES)[k - 1]} ${y}`; };
  const depData = d.departments.find(x => x.dep === dep);
  const shown = sys || depData?.capital || '';
  const lineOf = (s: Sys) => (q === 30 && s.b30 ? s.b30 : q === 300 && s.b300 ? s.b300 : s.bill);
  const lineQ = q === 30 || q === 300 ? q : 100;
  const picked = d.systems.find(s => s.dep === dep && s.sys === shown);
  const nat = d.national.filter(v => v != null).length >= 3 ? d.national : (d.capitals_median ?? d.national);
  const series = [
    ...(picked ? [{ key: 'sys', label: picked.sys, color: TERRA, values: lineOf(picked) }] : []),
    ...(lineQ === 100 && depData && depData.bill.filter(v => v != null).length >= 3 ? [{ key: 'dep', label: en ? `${dep}, median` : `${dep}, mediana`, color: TEAL, values: depData.bill }] : []),
    ...(lineQ !== 100 ? [] : [{ key: 'pe', label: nat === d.national ? (en ? 'Peru, median' : 'Perú, mediana') : (en ? 'Peru (capitals)' : 'Perú (capitales)'), color: INK, values: nat }]),
  ];
  const months = d.months.map(month);
  const filled = Math.max(d.national.filter(v => v != null).length, (d.capitals_median ?? []).filter(v => v != null).length);
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-6" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link> / {en ? 'Electricity' : 'Electricidad'}</nav>
        <p className="flex items-center gap-2.5 text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}><TopicIcon topic="bulb" size={30} />{en ? 'Prices and inflation' : 'Precios e inflación'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2rem, 4.4vw, 3rem)', lineHeight: 1.1 }}>
          {en ? `A home using ${q} kWh a month pays from ${S(lo.v)} to ${S(hi.v)}, depending on where it is`
              : `Una casa que usa ${q} kWh al mes paga de ${S(lo.v)} a ${S(hi.v)}, según dónde viva`}
        </h1>
        <p className="text-[17px] max-w-3xl mb-10" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? `The lowest bill is in ${lo.s.sys} (${lo.s.dep}) and the highest in ${hi.s.sys} (${hi.s.dep}). Residential tariff of each of the ${d.metadata.n_systems} electric systems with a published sheet, in force on ${d.metadata.latest_sheet}.`
              : `El recibo más bajo está en ${lo.s.sys} (${lo.s.dep}) y el más alto en ${hi.s.sys} (${hi.s.dep}). Tarifa residencial de cada uno de los ${d.metadata.n_systems} sistemas eléctricos con pliego publicado, vigente al ${d.metadata.latest_sheet.split('-').reverse().join('/')}.`}
        </p>

        <div className="flex flex-wrap items-center gap-2 mb-8" role="group" aria-label={en ? 'Monthly consumption' : 'Consumo al mes'}>
          <span className="text-sm font-semibold mr-1">{en ? 'Monthly consumption:' : 'Consumo al mes:'}</span>
          {(d.metadata.levels ?? [100]).map(k => (
            <button key={k} onClick={() => setQ(k)} className="px-3 py-1.5 rounded-full text-sm font-semibold" style={{ background: q === k ? INK : 'transparent', color: q === k ? 'white' : INK, border: `1px solid ${q === k ? INK : RULE}` }}>{k} kWh</button>
          ))}
          <span className="text-sm" style={{ color: SOFT }}>{q <= 140 ? (en ? 'with the FOSE discount for homes up to 140 kWh' : 'con el descuento FOSE, que rige hasta 140 kWh') : (en ? 'above 140 kWh there is no FOSE discount' : 'sobre 140 kWh no hay descuento FOSE')} · {en ? `${num(en, median(all.map(a => a.v)) / q * 100, 1)} cents per kWh, Peru median` : `${num(en, median(all.map(a => a.v)) / q * 100, 1)} céntimos por kWh, mediana del Perú`}</span>
        </div>
        <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{en ? 'Each department' : 'Cada departamento'}</h2>
        <p className="text-[15px] mb-4" style={{ color: SOFT }}>{en ? 'Point: median of its electric systems. Bar: cheapest to most expensive system. Click to see it below.' : 'Punto: mediana de sus sistemas eléctricos. Barra: del sistema más barato al más caro. Toca uno para verlo abajo.'}</p>
        <div className="mb-12" style={{ borderTop: `1px solid ${RULE}` }}>
          {deps.map(x => (
            <button key={x.dep} onClick={() => { setDep(x.dep); setSys(''); }} className="w-full grid grid-cols-[8.5rem,1fr,5.5rem] items-center gap-3 py-2 text-left hover:bg-[#FBF6EE]"
              style={{ borderBottom: `1px solid ${RULE}`, background: x.dep === dep ? '#FBF1EA' : undefined }}>
              <span className="text-[15px] font-semibold truncate">{x.dep}</span>
              <span className="relative h-5">
                <span className="absolute top-1/2 -translate-y-1/2 h-2 rounded-full" style={{ left: `${(x.min / top) * 100}%`, width: `${Math.max(((x.max - x.min) / top) * 100, 0.6)}%`, background: TERRA, opacity: 0.3 }} />
                <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full" style={{ left: `${(x.latest / top) * 100}%`, background: TERRA }} />
              </span>
              <span className="text-right tabular-nums text-[15px]">{S(x.latest)}</span>
            </button>
          ))}
        </div>

        <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{en ? `How it changed: ${dep}` : `Cómo cambió: ${dep}`}</h2>
        <p className="text-[15px] mb-4" style={{ color: SOFT }}>
          {en ? `Monthly bill for ${lineQ} kWh. Each sheet holds until the next one.` : `Recibo de ${lineQ} kWh, mes a mes. Cada pliego rige hasta el siguiente.`}
          {en ? ' The main system of each department has its history since 2022; the others are being added night by night.' : ' El sistema principal de cada departamento ya tiene su historia desde 2022; los demás se van completando noche a noche.'}
        </p>
        <label className="block text-sm font-semibold mb-3">{en ? 'Electric system' : 'Sistema eléctrico'}
          <select value={sys} onChange={e => setSys(e.target.value)} className="block w-full sm:w-96 mt-1 bg-transparent border border-stone-400 rounded-lg px-3 py-2">
            <option value="">{depData?.capital ? (en ? `Main system: ${depData.capital}` : `Sistema principal: ${depData.capital}`) : (en ? 'Department median' : 'Mediana del departamento')}</option>
            {systems.map(s => <option key={s.sys} value={s.sys}>{s.sys}{COMPANY[s.sys] ? ` (${COMPANY[s.sys]})` : ''}</option>)}
          </select>
        </label>
        <div className="mb-12">{filled >= 3
          ? <MultiLineChart id={`luz-${dep}-${sys}`} x={months} en={en} dec={2} pre="S/ " series={series} />
          : <p className="text-[15px] py-6 px-5 rounded-xl" style={{ background: PAPER, border: `1px solid ${RULE}` }}>{en
              ? 'The sheets since 2022 are being read night by night; the line appears once most systems have them.'
              : 'Los pliegos desde 2022 se están leyendo noche a noche; la línea aparece cuando la mayoría de sistemas los tenga.'}</p>}</div>

        <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{en ? `Electric systems of ${dep}` : `Sistemas eléctricos de ${dep}`}</h2>
        <div className="mb-10" style={{ borderTop: `1px solid ${RULE}` }}>
          {systems.map(s => (
            <button key={s.sys} onClick={() => setSys(s.sys)} className="w-full flex items-baseline justify-between gap-3 py-2 text-left hover:bg-[#FBF6EE]" style={{ borderBottom: `1px solid ${RULE}`, background: s.sys === sys ? '#EAF4F2' : undefined }}>
              <span className="text-[15px]">{s.sys}{COMPANY[s.sys] && <span style={{ color: SOFT }}> · {COMPANY[s.sys]}</span>}</span>
              <span className="tabular-nums text-[15px]">{S(s.now as number)} <span style={{ color: SOFT }}>· {num(en, last(s.kwh) as number, 2)} {en ? 'cents/kWh' : 'ctm/kWh'}</span></span>
            </button>
          ))}
        </div>

        <div className="max-w-3xl text-[14px] leading-relaxed" style={{ color: SOFT, background: PAPER, border: `1px solid ${RULE}`, borderRadius: 14, padding: '16px 20px' }}>
          {en ? 'Bill before IGV and other charges, under the BT5B residential tariff: up to 30 kWh one price; from 31 to 140 kWh the first 30 plus the rest at the 31-140 price; above 140 kWh every kWh at the higher price, with no FOSE discount. Rural systems under MCTER, the mechanism that lowers residential tariffs, show the price after it. Source: Osinergmin, tariff sheets of each electric system, read every day by Qhawarina.'
              : 'Recibo sin IGV ni otros cargos, con la tarifa residencial BT5B: hasta 30 kWh, un precio; de 31 a 140 kWh, los primeros 30 más el resto al precio de ese tramo; sobre 140 kWh, todo al precio más alto y sin descuento FOSE. En los sistemas rurales con MCTER, el mecanismo que rebaja la tarifa residencial, se usa el precio ya rebajado. Fuente: Osinergmin, pliego tarifario de cada sistema eléctrico, leído cada día por Qhawarina.'}
          {' '}<a href="/assets/data/electricity_tariffs.json" className="underline" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </div>
      </div>
    </div>
  );
}
