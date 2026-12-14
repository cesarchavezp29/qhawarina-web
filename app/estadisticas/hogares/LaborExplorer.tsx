'use client';

import { useEffect, useState } from 'react';
import MultiLineChart from '../../components/MultiLineChart';
import { num } from '../../lib/fmt';

/* Income explorer (ChatGPT round 49): one chart, three concepts that are never mixed on one line set, an optional
   disaggregation, and the minimum wage only as a reference. Cells below the Qhawarina sample thresholds arrive as
   null from the pipeline and show as gaps, never interpolated. */

interface Explorer {
  years: number[];
  base_year: number;
  min_wage_real: (number | null)[];
  share_with_income: (number | null)[];
  share_with_income_total?: (number | null)[];
  series: Record<string, (number | null)[]>; // key: concept|definition|dimension|group|stat
}

const INK = '#2D3142', SOFT = '#5F605B', RULE = '#E4DFD6';
const PAL = ['#257de0', '#00b894', '#f47230', '#6a4ce2', '#f2a600', '#ee7fac'];

type Concept = 'worker' | 'employee' | 'pet';
const CONCEPTS: { key: Concept; es: string; en: string; stat: string; textEs: string; textEn: string }[] = [
  { key: 'worker', es: 'Cuánto gana cada trabajador', en: 'What each worker earns', stat: 'p50',
    textEs: 'Ingreso mensual de la ocupación principal y la secundaria de las personas que trabajan: sueldos, ganancias de negocios, pagos en especie y producción propia. Incluye a los trabajadores familiares sin pago.',
    textEn: 'Monthly income from the main and secondary job of people who work: wages, business profits, pay in kind and own production. Unpaid family workers are included.' },
  { key: 'employee', es: 'Ingreso de los asalariados', en: 'Pay of employees', stat: 'p50',
    textEs: 'Ingreso en dinero, antes de descuentos, de la ocupación principal de quienes trabajan para un empleador (empleados, obreros y trabajadores del hogar). Incluye horas extras, bonos, refrigerio, movilidad y comisiones. No incluye a independientes ni a dueños de negocio.',
    textEn: 'Gross cash pay from the main job of people who work for an employer (employees, manual workers and domestic workers). It includes overtime, bonuses, meal and transport allowances and commissions. Self-employed people and business owners are not included.' },
  { key: 'pet', es: 'Ingreso laboral por persona de 14 años o más', en: 'Labor income per person aged 14+', stat: 'mean',
    textEs: 'Ingreso laboral de todas las personas de 14 años o más, incluidas las que no tienen ingresos laborales (estudiantes, quienes se dedican al hogar o no trabajan).',
    textEn: 'Labor income of everyone aged 14 or more, including those with no labor income (students, people looking after the home or not working).' },
];

const STATS: { key: string; es: string; en: string; color: string }[] = [
  { key: 'p10', es: 'Percentil 10', en: 'Percentile 10', color: PAL[0] },
  { key: 'p25', es: 'Percentil 25', en: 'Percentile 25', color: PAL[1] },
  { key: 'p50', es: 'Mediana', en: 'Median', color: PAL[2] },
  { key: 'mean', es: 'Promedio', en: 'Average', color: PAL[3] },
  { key: 'p75', es: 'Percentil 75', en: 'Percentile 75', color: PAL[4] },
  { key: 'p90', es: 'Percentil 90', en: 'Percentile 90', color: PAL[5] },
];
const STAT_HELP: Record<string, { es: string; en: string }> = {
  p10: { es: '1 de cada 10 tiene menos', en: '1 in 10 have less' }, p25: { es: '1 de cada 4 tiene menos', en: '1 in 4 have less' },
  p50: { es: 'la mitad tiene menos', en: 'half have less' }, mean: { es: 'el total dividido entre todos', en: 'the total divided among everyone' },
  p75: { es: '1 de cada 4 tiene más', en: '1 in 4 have more' }, p90: { es: '1 de cada 10 tiene más', en: '1 in 10 have more' },
};

const DIMS: { key: string; es: string; en: string; groups: { key: string; es: string; en: string }[] }[] = [
  { key: 'total', es: 'Todo el Perú', en: 'All of Peru', groups: [{ key: 'total', es: 'Perú', en: 'Peru' }] },
  { key: 'sex', es: 'Sexo', en: 'Sex', groups: [{ key: 'hombre', es: 'Hombres', en: 'Men' }, { key: 'mujer', es: 'Mujeres', en: 'Women' }] },
  { key: 'area', es: 'Ciudad o campo', en: 'Urban or rural', groups: [{ key: 'urbana', es: 'Urbana', en: 'Urban' }, { key: 'rural', es: 'Rural', en: 'Rural' }] },
  { key: 'region', es: 'Región', en: 'Region', groups: [{ key: 'lima', es: 'Lima Metro', en: 'Lima Metro' }, { key: 'costa', es: 'Resto de la costa', en: 'Rest of the coast' }, { key: 'sierra', es: 'Sierra', en: 'Highlands' }, { key: 'selva', es: 'Selva', en: 'Amazon' }] },
  { key: 'age', es: 'Edad', en: 'Age', groups: [{ key: '14-24', es: '14 a 24 años', en: '14 to 24' }, { key: '25-44', es: '25 a 44 años', en: '25 to 44' }, { key: '45-64', es: '45 a 64 años', en: '45 to 64' }, { key: '65+', es: '65 años o más', en: '65 or more' }] },
  { key: 'education', es: 'Educación', en: 'Education', groups: [{ key: 'primaria', es: 'Hasta primaria', en: 'Up to primary' }, { key: 'secundaria', es: 'Secundaria', en: 'Secondary' }, { key: 'superior_no_univ', es: 'Superior técnica', en: 'Technical college' }, { key: 'universitaria', es: 'Universitaria', en: 'University' }] },
  { key: 'formality', es: 'Formal o informal', en: 'Formal or informal', groups: [{ key: 'formal', es: 'Formal', en: 'Formal' }, { key: 'informal', es: 'Informal', en: 'Informal' }] },
];

function Pills<T extends string>({ label, items, on, onClick, en }: { label: string; items: { key: T; es: string; en: string; color?: string }[]; on: (k: T) => boolean; onClick: (k: T) => void; en: boolean }) {
  return (
    <div className="mb-3">
      <p className="text-[13px] mb-1.5 font-semibold uppercase tracking-wide" style={{ color: SOFT }}>{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {items.map(x => {
          const a = on(x.key);
          return (
            <button key={x.key} onClick={() => onClick(x.key)} aria-pressed={a} className="text-[15px] px-3.5 py-1.5 rounded-full transition-colors inline-flex items-center gap-2"
              style={{ background: a ? '#F1ECE3' : 'white', color: INK, border: `1px solid ${a ? INK : RULE}`, fontWeight: a ? 700 : 400 }}>
              {x.color && <span aria-hidden style={{ width: 14, height: 3, background: a ? x.color : RULE, display: 'inline-block', borderRadius: 2 }} />}
              {en ? x.en : x.es}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function LaborExplorer({ en }: { en: boolean }) {
  const [data, setData] = useState<Explorer | null>(null);
  const [concept, setConcept] = useState<Concept>('worker');
  const [dim, setDim] = useState('total');
  const [stats, setStats] = useState<string[]>(['p50']);
  const [extra, setExtra] = useState(true);
  const [mw, setMw] = useState(false);

  useEffect(() => { fetch('/assets/data/peru_labor_explorer.json').then(r => r.json()).then(setData).catch(() => setData(null)); }, []);

  const pickConcept = (c: Concept) => {
    const meta = CONCEPTS.find(x => x.key === c)!;
    setConcept(c); setStats([meta.stat]);
    if (c === 'pet' && dim === 'formality') setDim('total');
  };
  const pickStat = (s: string) => {
    if (dim !== 'total') return setStats([s]);
    setStats(cur => {
      const next = cur.includes(s) ? cur.filter(k => k !== s) : [...cur, s];
      return next.length ? next : [s];
    });
  };
  const pickDim = (d: string) => { setDim(d); if (d !== 'total') setStats(cur => [cur[0]]); };

  if (!data) return null;
  const meta = CONCEPTS.find(x => x.key === concept)!;
  const def = concept === 'employee' ? 'monetary' : extra ? 'total' : 'ordinary';
  const D = DIMS.find(x => x.key === dim)!;
  const get = (g: string, s: string) => data.series[`${concept}|${def}|${dim}|${g}|${s}`] ?? data.years.map(() => null);
  const series = dim === 'total'
    ? STATS.filter(s => stats.includes(s.key)).map(s => ({ key: s.key, label: en ? s.en : s.es, color: s.color, values: get('total', s.key) }))
    : D.groups.map((g, i) => ({ key: g.key, label: en ? g.en : g.es, color: PAL[[0, 2, 1, 3][i] ?? i], values: get(g.key, stats[0]) }));
  const spatial = dim === 'region' || dim === 'area';
  if (mw && !spatial) series.push({ key: 'mw', label: en ? 'Minimum wage' : 'Sueldo mínimo', color: SOFT, values: data.min_wage_real, dashed: true } as typeof series[number] & { dashed: boolean });
  const zeros = series.filter(s => s.key !== 'mw' && s.values.every(v => v == null || v === 0)).length;
  // a gap is a missing year inside a line's own span (formality simply starts in 2012)
  const gaps = series.some(s => {
    if (s.key === 'mw') return false;
    const f = s.values.findIndex(v => v != null), l = s.values.length - 1 - [...s.values].reverse().findIndex(v => v != null);
    return f >= 0 && s.values.slice(f, l + 1).some(v => v == null);
  });
  const n = data.years.length - 1;
  const st = STATS.find(s => s.key === stats[0])!;
  const share = (extra && data.share_with_income_total) || data.share_with_income;

  return (
    <div>
      <Pills label={en ? 'What to measure' : 'Qué medir'} items={CONCEPTS} on={k => k === concept} onClick={pickConcept} en={en} />
      <Pills label={en ? 'Split by' : 'Desagregar por'} items={DIMS.filter(d => concept !== 'pet' || d.key !== 'formality')} on={k => k === dim} onClick={pickDim} en={en} />
      <Pills label={dim === 'total' ? (en ? 'Statistic (click to add or remove)' : 'Estadística (haz clic para agregar o quitar)') : (en ? 'Statistic (one at a time when splitting)' : 'Estadística (una a la vez al desagregar)')}
        items={STATS.map(s => ({ ...s, color: dim === 'total' ? s.color : undefined }))} on={k => stats.includes(k)} onClick={pickStat} en={en} />
      <div className="flex flex-wrap gap-x-6 gap-y-1 mb-4 text-[15px]" style={{ color: INK }}>
        {concept !== 'employee' && <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={extra} onChange={e => setExtra(e.target.checked)} />{en ? 'Include extraordinary labor income (bonuses, CTS severance deposits, profit sharing, school and holiday bonuses)' : 'Incluir ingresos extraordinarios por trabajo (gratificaciones, CTS, utilidades, escolaridad y vacaciones)'}</label>}
        {!spatial && <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={mw} onChange={e => setMw(e.target.checked)} />{en ? 'Show the minimum wage' : 'Mostrar el sueldo mínimo'}</label>}
      </div>
      <p className="text-[15px] leading-relaxed mb-3 max-w-[760px]" style={{ color: INK }}>
        {en ? meta.textEn : meta.textEs}
        {dim !== 'total' && ` ${en ? `Each line is the ${st.en.toLowerCase()} (${STAT_HELP[st.key].en}) of one group.` : `Cada línea es ${st.key === 'mean' ? 'el promedio' : st.key === 'p50' ? 'la mediana' : `el ${st.es.toLowerCase()}`} (${STAT_HELP[st.key].es}) de un grupo.`}`}
        {concept === 'pet' && ` ${en ? `In ${data.years[n]}, ${num(en, share[n] ?? 0, 0)}% had some labor income.` : `En ${data.years[n]}, el ${num(en, share[n] ?? 0, 0)}% tuvo algún ingreso laboral.`}`}
      </p>
      <MultiLineChart id={`lab-${concept}-${def}-${dim}-${stats.join('-')}-${mw ? 'mw' : ''}`} x={data.years.map(String)} en={en} dec={0} pre="S/ " series={series}
        caption={{
          title: `${en ? meta.en : meta.es}${dim !== 'total' ? ` · ${en ? D.en : D.es} · ${en ? st.en : st.es}` : ''}`,
          note: `${en ? meta.textEn : meta.textEs} ${en ? `Monthly soles of ${data.base_year} at Lima prices${concept !== 'employee' ? (extra ? ', including extraordinary income' : ', excluding extraordinary income') : ''}.` : `Soles mensuales de ${data.base_year} a precios de Lima${concept !== 'employee' ? (extra ? ', con ingresos extraordinarios' : ', sin ingresos extraordinarios') : ''}.`}${spatial ? (en ? ' Adjusted for regional price differences.' : ' Ajustado por diferencias de precios entre zonas.') : ''} ${en ? 'Source: INEI, ENAHO. Calculated by Qhawarina (qhawarina.pe).' : 'Fuente: INEI, ENAHO. Cálculo de Qhawarina (qhawarina.pe).'}`,
        }} />
      <p className="text-[13px] mt-2 max-w-[760px]" style={{ color: SOFT }}>
        {en ? `Monthly soles of ${data.base_year} at Lima prices.` : `Soles mensuales de ${data.base_year} a precios de Lima.`}
        {spatial && ` ${en ? 'Amounts are adjusted with the INEI spatial price index and expressed at Lima prices, to compare what the money buys across areas: they are not the amounts actually received. Without that adjustment, Metropolitan Lima has the highest incomes. Differences of a few dozen soles between groups may not be meaningful.' : 'Los montos se ajustan con el índice espacial de precios del INEI y se expresan a precios de Lima, para comparar cuánto alcanza el dinero entre zonas: no son los montos recibidos. Sin ese ajuste, Lima Metropolitana tiene los ingresos más altos. Diferencias de unas decenas de soles entre grupos pueden no ser significativas.'}`}
        {mw && !spatial && ` ${en ? 'The minimum wage is a base wage for full-time private-sector employees. These figures include other people and other pay, so it is a reference, not a threshold.' : 'El sueldo mínimo es un sueldo base para asalariados del sector privado a tiempo completo. Estas cifras incluyen a otras personas y otros pagos, así que es una referencia, no un piso.'}`}
        {extra && concept !== 'employee' && ` ${en ? 'Extraordinary income is what was received over the last 12 months, divided by 12.' : 'Los ingresos extraordinarios son los recibidos en los últimos 12 meses, divididos entre 12.'}`}
        {dim === 'formality' && ` ${en ? 'Formal or informal refers to the main job: employees are formal when their employer pays health insurance, independents and employers when the business is registered with SUNAT, and unpaid family workers are informal. INEI definition, rebuilt for 2024 and 2025 and available from 2012.' : 'Formal o informal se refiere a la ocupación principal: un asalariado es formal si su empleador le paga un seguro de salud, un independiente o empleador si su negocio está registrado en la SUNAT, y los trabajadores familiares sin pago son informales. Definición del INEI, reconstruida para 2024 y 2025 y disponible desde 2012.'}`}
        {zeros > 0 && ` ${en ? 'A line stuck at zero means that at least that share of the group had no labor income, so several low percentiles can coincide at zero.' : 'Una línea pegada en cero significa que al menos esa parte del grupo no tuvo ingreso laboral, por eso varios percentiles bajos pueden coincidir en cero.'}`}
        {` ${en ? 'The 2020 drop reflects the pandemic lockdown.' : 'La caída de 2020 refleja el confinamiento por la pandemia.'}`}
        {gaps && ` ${en ? 'Gaps mark years with too few survey cases to publish.' : 'Los cortes en una línea marcan años con muy pocos casos en la encuesta para publicar la cifra.'}`}
        {` ${en ? 'Source: INEI, ENAHO. Calculated by Qhawarina.' : 'Fuente: INEI, ENAHO. Cálculo de Qhawarina.'}`}
      </p>
    </div>
  );
}
