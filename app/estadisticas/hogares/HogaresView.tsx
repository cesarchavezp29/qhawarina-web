'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import MultiLineChart from '../../components/MultiLineChart';
import { num } from '../../lib/fmt';

interface Data {
  metadata: { last_year: number };
  years: number[]; income: Record<string, number[]>; p90_p10: number[]; min_wage_real?: (number | null)[]; labor?: Record<string, (number | null)[]> | null; gini: Record<string, number[]>;
  poverty: number[]; extreme_poverty: number[];
  transitions: { from: number; to: number; entry: number; exit: number }[];
  budget_years: number[]; budget: { code: number; name: { es: string; en: string }; share: number[] }[];
}
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DFD6', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
type Opt = { key: string; es: string; en: string; values: (number | null)[]; dec: number; pre?: string; suf?: string };

function Picker({ years, options, en, id }: { years: number[]; options: Opt[]; en: boolean; id: string }) {
  const [key, setKey] = useState(options[0].key);
  const o = options.find(x => x.key === key)!;
  const points = useMemo(() => years.flatMap((y, i) => (o.values[i] == null ? [] : [{ d: String(y), v: o.values[i] as number }])), [years, o]);
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4" role="group">
        {options.map(x => (
          <button key={x.key} onClick={() => setKey(x.key)} className="text-[15px] px-3.5 py-1.5 rounded-full transition-colors"
            style={{ background: x.key === key ? TERRA : 'white', color: x.key === key ? 'white' : INK, border: `1px solid ${x.key === key ? TERRA : RULE}`, fontWeight: x.key === key ? 700 : 400 }}>
            {en ? x.en : x.es}
          </button>
        ))}
      </div>
      <LiveChart id={`${id}-${key}`} points={points} en={en} dec={o.dec} pre={o.pre ?? ''} suf={o.suf ?? ''} height={300} ranges={false} />
    </div>
  );
}

/* Income: several points of the distribution at once. Series in soles add up on one chart; the share of the
   minimum wage is in %, a different unit, so it is shown alone (one axis only). Colours are fixed per series. */
type IOpt = Opt & { short: { es: string; en: string }; color: string; dashed?: boolean; alone?: boolean };
function IncomePicker({ years, options, en, initial = ['median'], id = 'inc' }: { years: number[]; options: IOpt[]; en: boolean; initial?: string[]; id?: string }) {
  const [sel, setSel] = useState<string[]>(initial);
  const alone = options.find(o => o.alone && sel.includes(o.key));
  const click = (o: IOpt) => {
    if (o.alone) return setSel([o.key]);
    setSel(cur => {
      const base = cur.filter(k => !options.find(x => x.key === k)?.alone);
      const next = base.includes(o.key) ? base.filter(k => k !== o.key) : [...base, o.key];
      return next.length ? next : [o.key];
    });
  };
  const shown = options.filter(o => sel.includes(o.key));
  const points = alone ? years.flatMap((y, i) => (alone.values[i] == null ? [] : [{ d: String(y), v: alone.values[i] as number }])) : [];
  return (
    <div>
      <p className="text-[14px] mb-2" style={{ color: SOFT }}>{en ? 'Click to add or remove series.' : 'Haz clic para agregar o quitar series.'}</p>
      <div className="flex flex-wrap gap-2 mb-4" role="group">
        {options.map(x => {
          const on = sel.includes(x.key);
          return (
            <button key={x.key} onClick={() => click(x)} aria-pressed={on} className="text-[15px] px-3.5 py-1.5 rounded-full transition-colors inline-flex items-center gap-2"
              style={{ background: on ? '#F1ECE3' : 'white', color: INK, border: `1px solid ${on ? INK : RULE}`, fontWeight: on ? 700 : 400 }}>
              {!x.alone && <span aria-hidden style={{ width: 14, height: 3, background: on ? x.color : RULE, display: 'inline-block', borderRadius: 2 }} />}
              {en ? x.en : x.es}
            </button>
          );
        })}
      </div>
      {alone
        ? <LiveChart id={`${id}-${alone.key}`} points={points} en={en} dec={alone.dec} pre={alone.pre ?? ''} suf={alone.suf ?? ''} height={300} ranges={false} />
        : <MultiLineChart id={`${id}-${sel.join('-')}`} x={years.map(String)} en={en} dec={0} pre="S/ "
            series={shown.map(o => ({ key: o.key, label: en ? o.short.en : o.short.es, color: o.color, values: o.values, dashed: o.dashed }))} />}
    </div>
  );
}

/* Entries and exits: two rates with different reference populations, so two series side by side, never added up. */
function Transitions({ rows, en }: { rows: Data['transitions']; en: boolean }) {
  const [hi, setHi] = useState(rows.length - 1);
  const W = 640, H = 280, L = 6, R = 6, T = 14, B = 30, max = Math.max(...rows.flatMap(r => [r.exit, r.entry])) * 1.1;
  const bw = (W - L - R) / rows.length, y = (v: number) => T + (1 - v / max) * (H - T - B);
  const r = rows[hi];
  return (
    <div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] mb-2">
        <span><span className="inline-block w-3 h-3 rounded-sm mr-1.5 align-[-1px]" style={{ background: TERRA }} />{en ? 'Entered poverty (% of those who were not poor)' : 'Entraron a la pobreza (% de quienes no eran pobres)'}</span>
        <span><span className="inline-block w-3 h-3 rounded-sm mr-1.5 align-[-1px]" style={{ background: TEAL }} />{en ? 'Left poverty (% of those who were poor)' : 'Salieron de la pobreza (% de quienes eran pobres)'}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={en ? 'Entries into and exits from poverty by year' : 'Entradas y salidas de la pobreza por año'} onPointerLeave={() => setHi(rows.length - 1)}>
        {[20, 40].filter(g => g < max).map(g => (
          <g key={g}><line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={INK} strokeOpacity="0.09" /><text x={L + 2} y={y(g) - 4} fontSize="12" fill={SOFT}>{g}%</text></g>
        ))}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeOpacity="0.45" />
        <text x={W - R - 4} y={T + 6} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.75" textAnchor="end" style={{ letterSpacing: '0.02em' }}>qhawarina.pe</text>
        {rows.map((t, i) => (
          <g key={t.to} onPointerEnter={() => setHi(i)} onPointerDown={() => setHi(i)} style={{ cursor: 'pointer' }}>
            <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill={i === hi ? INK : 'transparent'} opacity="0.05" />
            <rect x={L + i * bw + bw * 0.14} y={y(t.entry)} width={bw * 0.34} height={H - B - y(t.entry)} fill={TERRA} opacity={i === hi ? 1 : 0.55} rx="2" />
            <rect x={L + i * bw + bw * 0.52} y={y(t.exit)} width={bw * 0.34} height={H - B - y(t.exit)} fill={TEAL} opacity={i === hi ? 1 : 0.55} rx="2" />
            {(i % 2 === 1 || i === rows.length - 1) && <text x={L + i * bw + bw / 2} y={H - 9} fontSize="12.5" fill={SOFT} textAnchor="middle">{t.to}</text>}
          </g>
        ))}
      </svg>
      <p className="text-[16px] mt-2" style={{ lineHeight: 1.5 }}>
        {en
          ? <>Between <b>{r.from}</b> and <b>{r.to}</b>, <b style={{ color: TERRA }}>{num(en, r.entry, 1)}%</b> of people who were not poor fell into poverty, and <b style={{ color: TEAL }}>{num(en, r.exit, 1)}%</b> of those who were poor left it.</>
          : <>Entre <b>{r.from}</b> y <b>{r.to}</b>, <b style={{ color: TERRA }}>{num(en, r.entry, 1)}%</b> de quienes no eran pobres cayó en la pobreza, y <b style={{ color: TEAL }}>{num(en, r.exit, 1)}%</b> de quienes eran pobres salió de ella.</>}
      </p>
    </div>
  );
}

/* What households spend on: the years run by themselves until the reader takes the slider. */
function Budget({ data, en }: { data: Data; en: boolean }) {
  const n = data.budget_years.length;
  const [i, setI] = useState(n - 1);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => setI(v => (v >= n - 1 ? 0 : v + 1)), i >= n - 1 ? 3500 : 650);
    return () => clearTimeout(t);
  }, [i, auto, n]);
  const rows = [...data.budget].sort((a, b) => b.share[n - 1] - a.share[n - 1]);
  const max = Math.max(...data.budget.flatMap(g => g.share));
  return (
    <div>
      <div className="flex items-center gap-4 mb-4">
        <span style={{ fontFamily: SERIF, fontSize: '2.6rem', lineHeight: 1, minWidth: '5.5rem' }}>{data.budget_years[i]}</span>
        <input type="range" min={0} max={n - 1} value={i} onChange={e => { setAuto(false); setI(Number(e.target.value)); }} className="flex-1" style={{ accentColor: TERRA }} aria-label={en ? 'Year' : 'Año'} />
      </div>
      {rows.map(g => (
        <div key={g.code} className="grid grid-cols-[minmax(0,230px),1fr,56px] items-center gap-3 py-1.5 text-[16px]">
          <span className="truncate">{en ? g.name.en : g.name.es}</span>
          <span className="h-5 rounded-r" style={{ width: `${(g.share[i] / max) * 100}%`, background: g.code === 1 ? TERRA : '#D9A892', transition: 'width .55s ease' }} />
          <span className="tabular-nums text-right font-semibold">{num(en, g.share[i], 1)}%</span>
        </div>
      ))}
      <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Share of household spending. The eight groups add up to 100%.' : 'Porcentaje del gasto del hogar. Los ocho grupos suman 100%.'}</p>
    </div>
  );
}

type Tab = 'ingresos' | 'desigualdad' | 'pobreza' | 'gasto';
const TABS: { key: Tab; es: string; en: string }[] = [
  { key: 'ingresos', es: 'Ingresos', en: 'Income' }, { key: 'desigualdad', es: 'Desigualdad', en: 'Inequality' },
  { key: 'pobreza', es: 'Pobreza y movilidad', en: 'Poverty and mobility' }, { key: 'gasto', es: 'En qué se gasta', en: 'What it is spent on' },
];

/* One page per subject (organization spec, Sociedad > Hogares); old #hash links land on the right page. */
const VIEWS: Record<Tab, { href: string; es: string; en: string; subEs: string; subEn: string }> = {
  ingresos: { href: '/estadisticas/hogares', es: 'Ingresos de los hogares', en: 'Household income', subEs: 'Cuánto dinero reciben los hogares peruanos.', subEn: 'How much money Peruvian households receive.' },
  desigualdad: { href: '/estadisticas/hogares/desigualdad', es: 'Desigualdad de ingresos', en: 'Income inequality', subEs: 'Cómo se distribuyen los ingresos en el Perú.', subEn: 'How income is distributed in Peru.' },
  gasto: { href: '/estadisticas/hogares/gasto', es: 'Gasto de los hogares', en: 'Household spending', subEs: 'En qué gastan su dinero las familias.', subEn: 'What families spend their money on.' },
  pobreza: { href: '/estadisticas/hogares/movilidad', es: 'Entradas y salidas de la pobreza', en: 'Moving in and out of poverty', subEs: 'Cuántas personas salen o caen en la pobreza cada año.', subEn: 'How many people leave or fall into poverty each year.' },
};
export type HogaresTab = Tab;

export default function HogaresView({ data, en, view = 'ingresos' }: { data: Data; en: boolean; view?: Tab }) {
  const V = VIEWS[view];
  const tab = view;
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1) as Tab; if (h !== view && VIEWS[h]) window.location.replace(VIEWS[h].href); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const n = data.years.length - 1, year = data.years[n];
  const med = data.income.median[n], pov = data.poverty[n], first = data.years[0];
  const INCOME: IOpt[] = [
    { key: 'median', es: 'Mediana (la mitad tiene menos)', en: 'Median (half have less)', short: { es: 'Mediano', en: 'Median' }, color: '#f47230', values: data.income.median, dec: 0, pre: 'S/ ' },
    { key: 'p10', es: 'Percentil 10 (1 de cada 10 tiene menos)', en: 'Percentile 10 (1 in 10 have less)', short: { es: 'Percentil 10', en: 'Percentile 10' }, color: '#257de0', values: data.income.p10, dec: 0, pre: 'S/ ' },
    { key: 'p25', es: 'Percentil 25', en: 'Percentile 25', short: { es: 'Percentil 25', en: 'Percentile 25' }, color: '#00b894', values: data.income.p25, dec: 0, pre: 'S/ ' },
    { key: 'p75', es: 'Percentil 75', en: 'Percentile 75', short: { es: 'Percentil 75', en: 'Percentile 75' }, color: '#f2a600', values: data.income.p75, dec: 0, pre: 'S/ ' },
    { key: 'p90', es: 'Percentil 90 (1 de cada 10 tiene más)', en: 'Percentile 90 (1 in 10 have more)', short: { es: 'Percentil 90', en: 'Percentile 90' }, color: '#ee7fac', values: data.income.p90, dec: 0, pre: 'S/ ' },
    { key: 'mean', es: 'Promedio', en: 'Average', short: { es: 'Promedio', en: 'Average' }, color: '#6a4ce2', values: data.income.mean, dec: 0, pre: 'S/ ' },
    ...(data.min_wage_real ? [
      { key: 'mw', es: 'Sueldo mínimo (para comparar)', en: 'Minimum wage (to compare)', short: { es: 'Sueldo mínimo', en: 'Minimum wage' }, color: SOFT, dashed: true, values: data.min_wage_real, dec: 0, pre: 'S/ ' },
      { key: 'mw_share', es: 'Ingreso mediano como % del sueldo mínimo', en: 'Median income as % of the minimum wage', short: { es: '% del mínimo', en: '% of minimum' }, color: INK, alone: true,
        values: data.income.median.map((m, i) => (m != null && data.min_wage_real![i] ? Math.round(1000 * m / data.min_wage_real![i]!) / 10 : null)), dec: 0, suf: '%' },
    ] : []),
  ];
  const lab = data.labor;
  const LABOR: IOpt[] = lab ? [
    { key: 'median_worker', es: 'Mediana por trabajador', en: 'Median per worker', short: { es: 'Med. trabajador', en: 'Median worker' }, color: '#f47230', values: lab.median_worker, dec: 0, pre: 'S/ ' },
    { key: 'mean_worker', es: 'Promedio por trabajador', en: 'Average per worker', short: { es: 'Prom. trabajador', en: 'Mean worker' }, color: '#6a4ce2', values: lab.mean_worker, dec: 0, pre: 'S/ ' },
    { key: 'mean_pet', es: 'Promedio por persona de 14 años o más', en: 'Average per person aged 14+', short: { es: 'Prom. 14+', en: 'Mean 14+' }, color: '#257de0', values: lab.mean_pet, dec: 0, pre: 'S/ ' },
    { key: 'median_pet', es: 'Mediana por persona de 14 años o más', en: 'Median per person aged 14+', short: { es: 'Med. 14+', en: 'Median 14+' }, color: '#00b894', values: lab.median_pet, dec: 0, pre: 'S/ ' },
    ...(data.min_wage_real ? [{ key: 'mw', es: 'Sueldo mínimo (para comparar)', en: 'Minimum wage (to compare)', short: { es: 'Sueldo mínimo', en: 'Minimum wage' }, color: SOFT, dashed: true, values: data.min_wage_real, dec: 0, pre: 'S/ ' }] : []),
    { key: 'share', es: '% de personas de 14 años o más con ingreso laboral', en: '% of people aged 14+ with labor income', short: { es: '% con ingreso', en: '% with income' }, color: INK, alone: true, values: lab.share_with_income, dec: 1, suf: '%' },
  ] : [];
  const UNEQUAL: Opt[] = [
    { key: 'ratio', es: 'Brecha entre los percentiles 90 y 10', en: 'Gap between percentiles 90 and 10', values: data.p90_p10, dec: 1 },
    { key: 'gini', es: 'Gini nacional', en: 'National Gini', values: data.gini.national, dec: 3 },
    { key: 'gini_u', es: 'Gini urbano', en: 'Urban Gini', values: data.gini.urban, dec: 3 },
    { key: 'gini_r', es: 'Gini rural', en: 'Rural Gini', values: data.gini.rural, dec: 3 },
  ];
  const POVERTY: Opt[] = [
    { key: 'pov', es: 'Pobreza', en: 'Poverty', values: data.poverty, dec: 1, suf: '%' },
    { key: 'ext', es: 'Pobreza extrema', en: 'Extreme poverty', values: data.extreme_poverty, dec: 1, suf: '%' },
  ];
  const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mb-1 text-balance" style={{ fontFamily: SERIF, fontSize: '1.7rem', lineHeight: 1.2 }}>{children}</h2>;
  const Sub = ({ children }: { children: React.ReactNode }) => <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{children}</p>;
  return (
    <div style={{ background: PAPER, color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Society · Households' : 'Sociedad · Hogares'}</p>
        <h1 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? V.en : V.es}</h1>
        <p className="text-[17px] max-w-3xl mb-2" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{en ? V.subEn : V.subEs}</p>
        {view === 'ingresos' && (
          <div className="flex flex-wrap items-baseline gap-x-4 my-4">
            <span style={{ fontFamily: SERIF, fontSize: 'clamp(3rem, 9vw, 5rem)', lineHeight: 1, color: TERRA }}>S/ {num(en, med)}</span>
            <span className="text-[16px] max-w-md" style={{ color: '#3A3D4A' }}>
              {en ? `a month per person (${year}). If each household's income is shared equally among all its members, children included, half of Peruvians get less than this. In ${first}, S/ ${data.income.median[0]}, in 2025 soles. It is not a wage: a household of two parents and two children living on S/ 3,800 has S/ 950 per person.` : `al mes por persona (${year}). Si el ingreso de cada hogar se reparte por igual entre todos sus miembros, niños incluidos, la mitad de los peruanos recibe menos que esto. En ${first} era S/ ${data.income.median[0]}, en soles de 2025. No es un sueldo: un hogar de papá, mamá y dos hijos que junta S/ 3.800 al mes tiene S/ 950 por persona.`}
            </span>
          </div>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] mb-8" style={{ color: SOFT }}>
          <span>{en ? 'See also:' : 'Ver también:'}</span>
          {(Object.keys(VIEWS) as Tab[]).filter(k => k !== view).map(k => (
            <Link key={k} href={VIEWS[k].href} className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? VIEWS[k].en : VIEWS[k].es}</Link>
          ))}
          <Link href="/estadisticas/pobreza" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Poverty in Peru' : 'Pobreza en el Perú'}</Link>
        </div>

        {tab === 'ingresos' && <section className="mb-14">
          <H2>{en ? 'What Peruvians live on' : 'Con cuánto viven los peruanos'}</H2>
          <Sub>{en ? 'Monthly household income divided among its members, in 2025 soles at Lima prices. It includes wages, business income, pensions, transfers and home production. It is income per person, not a wage: a family of four living on one minimum wage in 2025 (S/ 1,130) had about S/ 280 per person. The last two buttons compare it with the minimum wage, also in 2025 soles (minimum wage from BCRP). Choose which point of the distribution to look at.' : 'Ingreso mensual del hogar dividido entre sus miembros, en soles de 2025 a precios de Lima. Incluye sueldos, ganancias de negocios, pensiones, transferencias y producción para consumo propio. Es ingreso por persona, no un sueldo: una familia de cuatro que en 2025 vivía de un sueldo mínimo (S/ 1.130) tenía unos S/ 280 por persona. Los dos últimos botones lo comparan con el sueldo mínimo, también en soles de 2025 (sueldo mínimo del BCRP). Elige qué punto de la distribución mirar.'}</Sub>
          <IncomePicker years={data.years} options={INCOME} en={en} />
        </section>}

        {tab === 'ingresos' && LABOR.length > 0 && <section className="mb-14">
          <H2>{en ? 'What work pays' : 'Cuánto paga el trabajo'}</H2>
          <Sub>{en ? `Monthly income from the main and the secondary job: wages, business profits, pay in kind and own production, in 2025 soles at Lima prices. "Per worker" counts only people who work. "Per person aged 14+" spreads that income over everyone of working age, including those who study, look after the home or do not work, which is why it is lower. In ${year}, ${num(en, lab!.share_with_income[n] ?? 0, 0)}% of people aged 14 or more had some labor income.` : `Ingreso mensual de la ocupación principal y la secundaria: sueldos, ganancias de negocios, pagos en especie y producción propia, en soles de 2025 a precios de Lima. "Por trabajador" cuenta solo a quienes trabajan. "Por persona de 14 años o más" reparte ese ingreso entre toda la población en edad de trabajar, incluidos quienes estudian, se dedican al hogar o no trabajan, por eso es menor. En ${year}, el ${num(en, lab!.share_with_income[n] ?? 0, 0)}% de las personas de 14 años o más tuvo algún ingreso laboral.`}</Sub>
          <IncomePicker years={data.years} options={LABOR} en={en} initial={['median_worker', 'mw']} id="lab" />
        </section>}

        {tab === 'desigualdad' && <section className="mb-14">
          <H2>{en ? 'The gap between those with most and those with least' : 'La distancia entre los que más y los que menos tienen'}</H2>
          <Sub>{en ? `In ${first} the income at percentile 90 was ${num(en, data.p90_p10[0], 1)} times the income at percentile 10. In ${year}, ${num(en, data.p90_p10[n], 1)} times.` : `En ${first} el ingreso del percentil 90 era ${num(en, data.p90_p10[0], 1)} veces el del percentil 10. En ${year}, ${num(en, data.p90_p10[n], 1)} veces.`}</Sub>
          <Picker years={data.years} options={UNEQUAL} en={en} id="gap" />
        </section>}

        {tab === 'pobreza' && <section className="mb-14">
          <H2>{en ? `${num(en, pov, 1)}% of Peruvians are poor` : `El ${num(en, pov, 1)}% de los peruanos es pobre`}</H2>
          <Sub>{en ? `Official monetary poverty. Before the pandemic, in 2019, it was ${num(en, data.poverty[data.years.indexOf(2019)], 1)}%.` : `Pobreza monetaria oficial. Antes de la pandemia, en 2019, era ${num(en, data.poverty[data.years.indexOf(2019)], 1)}%.`}</Sub>
          <Picker years={data.years} options={POVERTY} en={en} id="pov" />
        </section>}

        {tab === 'pobreza' && <section className="mb-14">
          <H2>{en ? 'Poverty is not always the same people' : 'La pobreza no son siempre las mismas personas'}</H2>
          <Sub>{en ? 'Every year many people leave poverty and many others fall into it. The survey follows the same households from one year to the next. Move over the bars.' : 'Cada año mucha gente sale de la pobreza y mucha otra cae en ella. La encuesta sigue a los mismos hogares de un año al siguiente. Pasa el cursor por las barras.'}</Sub>
          <Transitions rows={data.transitions} en={en} />
          <p className="text-[14px] mt-3 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>{en ? 'The two percentages are not comparable as numbers of people: those who fall into poverty are counted among people who were not poor, and those who leave it among people who were. The first group is much larger.' : 'Los dos porcentajes no se comparan como cantidades de personas: quienes caen en pobreza se cuentan entre los que no eran pobres, y quienes salen, entre los que sí lo eran. El primer grupo es mucho más grande.'}</p>
        </section>}

        {tab === 'gasto' && <section className="mb-12">
          <H2>{en ? 'What households spend on' : 'En qué gastan los hogares'}</H2>
          <Sub>{en ? 'Out of every 100 soles a household spends, how much goes to each thing. The years run by themselves. Take the slider to stop on one.' : 'De cada 100 soles que gasta un hogar, cuánto va a cada cosa. Los años corren solos. Toma el control para detenerte en uno.'}</Sub>
          <Budget data={data} en={en} />
        </section>}

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en
            ? 'Source: INEI, National Household Survey (ENAHO) and ENAHO Panel. Calculated from the microdata by the Observatorio de Datos del Perú, a project by the same author. The poverty rate is the official one. These are survey figures, published once a year.'
            : 'Fuente: INEI, Encuesta Nacional de Hogares (ENAHO) y ENAHO Panel. Calculado sobre los microdatos por el Observatorio de Datos del Perú, un proyecto del mismo autor. La tasa de pobreza es la oficial. Son cifras de encuesta, que se publican una vez al año.'}
          {' '}<a href="/assets/data/peru_households.json" download className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
          {' · '}<a href="https://peruobservatorio.onrender.com/" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Explore more in the Observatorio' : 'Explorar más en el Observatorio'}</a>
        </p>
      </div>
    </div>
  );
}
