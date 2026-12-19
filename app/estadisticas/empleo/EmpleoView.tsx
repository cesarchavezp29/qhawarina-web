'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';

interface Data {
  metadata: { source: string; definition: string };
  dates: string[]; series: Record<string, (number | null)[]>;
  latest: Record<string, any>;
}
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DFD6';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const MEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type Opt = { key: string; es: string; en: string; dec: number; pre?: string; suf?: string };
const RATES: Opt[] = [
  { key: 'unemployment', es: 'Todos', en: 'Everyone', dec: 1, suf: '%' },
  { key: 'unemployment_women', es: 'Mujeres', en: 'Women', dec: 1, suf: '%' },
  { key: 'unemployment_men', es: 'Hombres', en: 'Men', dec: 1, suf: '%' },
  { key: 'unemployment_14_24', es: 'Jóvenes de 14 a 24', en: 'Aged 14 to 24', dec: 1, suf: '%' },
  { key: 'unemployment_25_44', es: 'De 25 a 44', en: 'Aged 25 to 44', dec: 1, suf: '%' },
  { key: 'unemployment_45', es: 'De 45 a más', en: 'Aged 45 and over', dec: 1, suf: '%' },
];
const WORK: Opt[] = [
  { key: 'income', es: 'Ingreso mensual', en: 'Monthly income', dec: 0, pre: 'S/ ' },
  { key: 'employed', es: 'Personas con empleo (miles)', en: 'People in work (thousands)', dec: 0 },
  { key: 'underemployment_share', es: 'Subempleo', en: 'Underemployment', dec: 1, suf: '%' },
  { key: 'small_firm_share', es: 'Trabaja en empresas de 1 a 10 personas', en: 'Works in firms of 1 to 10 people', dec: 1, suf: '%' },
];

function Picker({ data, options, en, id }: { data: Data; options: Opt[]; en: boolean; id: string }) {
  const [key, setKey] = useState(options[0].key);
  const o = options.find(x => x.key === key)!;
  const points = useMemo(() => data.dates.map((d, i) => ({ d, v: data.series[key][i] })).filter(p => p.v != null) as { d: string; v: number }[], [data, key]);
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
      <LiveChart id={`${id}-${key}`} points={points} en={en} dec={o.dec} pre={o.pre ?? ''} suf={o.suf ?? ''} height={320}
        cite={{ what: id === 'rate'
          ? (en ? `Unemployment rate${o.key === 'unemployment' ? '' : `, ${o.en.toLowerCase()}`}, Metropolitan Lima` : `Tasa de desempleo${o.key === 'unemployment' ? '' : ` (${o.es.toLowerCase()})`} en Lima Metropolitana`)
          : `${en ? o.en : o.es}${en ? ', Metropolitan Lima' : ' en Lima Metropolitana'}`, source: en ? 'INEI, Permanent Employment Survey' : 'INEI, Encuesta Permanente de Empleo', period: 'rolling' }}
        spans={[[60, en ? '5 years' : '5 años'], [120, en ? '10 years' : '10 años'], [0, en ? 'Since 2001' : 'Desde 2001']]} />
    </div>
  );
}

export default function EmpleoView({ data, en }: { data: Data; en: boolean }) {
  const L = data.latest;
  const n = (v: number, d = 1) => num(en, v, d);
  const [y, m] = L.month.split('-').map(Number);
  const names = en ? MEN : MES;
  const quarter = m >= 3 ? `${names[m - 3]}–${names[m - 1]} ${en ? '' : 'de '}${y}`       // the three months of the moving average
    : `${names[m + 9]} ${en ? '' : 'de '}${y - 1}–${names[m - 1]} ${en ? '' : 'de '}${y}`;
  const same = L.unemployment === L.unemployment_year_ago;
  const down = L.unemployment < L.unemployment_year_ago;
  const tiles = [
    { big: n(L.employed / 1000, 2), unit: en ? 'million people in work' : 'millones de personas con empleo',
      note: en ? `${L.employed_change_1y > 0 ? '+' : '−'}${Math.abs(L.employed_change_1y).toFixed(0)} thousand in a year` : `${L.employed_change_1y > 0 ? '+' : '−'}${Math.abs(L.employed_change_1y).toFixed(0)} mil en un año` },
    { big: `S/ ${n(Math.round(L.income), 0)}`, unit: en ? 'average monthly income' : 'ingreso mensual promedio',
      note: en ? `${L.income_change_1y_pct > 0 ? '+' : '−'}${n(Math.abs(L.income_change_1y_pct))}% in a year, before inflation` : `${L.income_change_1y_pct > 0 ? '+' : '−'}${n(Math.abs(L.income_change_1y_pct))}% en un año, sin descontar la inflación` },
    { big: `${n(L.underemployment_share)}%`, unit: en ? 'of workers are underemployed' : 'de quienes trabajan está subempleado',
      note: en ? `${n(L.underemployment_share_year_ago)}% a year ago` : `${n(L.underemployment_share_year_ago)}% hace un año` },
    { big: `${n(L.unemployment_14_24)}%`, unit: en ? 'unemployment among those aged 14 to 24' : 'de desempleo entre jóvenes de 14 a 24',
      note: en ? `Against ${n(L.unemployment)}% for all ages` : `Frente a ${n(L.unemployment)}% en todas las edades` },
  ];
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Employment in Lima' : 'Empleo en Lima'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en
            ? (same ? 'Unemployment in Lima is the same as a year ago' : down ? 'Unemployment in Lima is lower than a year ago' : 'Unemployment in Lima is higher than a year ago')
            : (same ? 'El desempleo en Lima es igual que hace un año' : down ? 'El desempleo en Lima es menor que hace un año' : 'El desempleo en Lima es mayor que hace un año')}
        </h1>
        <div className="flex flex-wrap items-baseline gap-x-4 mb-2">
          <span style={{ fontFamily: SERIF, fontSize: 'clamp(3.5rem, 10vw, 6rem)', lineHeight: 1, color: down ? TEAL : TERRA }}>{n(L.unemployment)}%</span>
          <span className="text-[17px]" style={{ color: '#3A3D4A' }}>
            {en ? `unemployed: out of every 100 people in Lima who work or look for work, about ${Math.round(L.unemployment)} have no job. A year ago it was ${n(L.unemployment_year_ago)}%.` : `de desempleo: de cada 100 personas que trabajan o buscan trabajo en Lima, unas ${Math.round(L.unemployment)} no tienen empleo. Hace un año era ${n(L.unemployment_year_ago)}%.`}
          </span>
        </div>
        <p className="text-[14px] mb-10" style={{ color: SOFT }}>{en ? `Official figure for ${quarter}.` : `Cifra oficial del trimestre ${quarter}.`}{' '}
          <Link href="/estadisticas/mercado-laboral" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'See the weekly labour market indicator' : 'Ver el indicador semanal del mercado laboral'}</Link></p>

        <section className="mb-14">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'Unemployment since 2001' : 'El desempleo desde 2001'}</h2>
          <p className="text-[15px] mb-4" style={{ color: SOFT }}>{en ? 'Percentage of the people who work or look for work. Choose a group and move over the chart.' : 'Porcentaje de las personas que trabajan o buscan trabajo. Elige un grupo y pasa el cursor por el gráfico.'}</p>
          <Picker data={data} options={RATES} en={en} id="rate" />
        </section>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8 mb-14">
          {tiles.map(t => (
            <div key={t.unit} className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
              <p style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1 }}>{t.big}</p>
              <p className="text-[16px] mt-2 mb-1" style={{ lineHeight: 1.35 }}>{t.unit}</p>
              <p className="text-[13px]" style={{ color: SOFT }}>{t.note}</p>
            </div>
          ))}
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'Income and the kind of work' : 'El ingreso y el tipo de trabajo'}</h2>
          <p className="text-[15px] mb-4" style={{ color: SOFT }}>{en ? 'Income in current soles, not adjusted for inflation.' : 'El ingreso está en soles corrientes, sin descontar la inflación.'}</p>
          <Picker data={data} options={WORK} en={en} id="work" />
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en
            ? 'Source: INEI, Permanent Employment Survey of Metropolitan Lima, through the statistical series of the BCRP. Every figure is the average of three months and the month shown is the last of the three. These are official figures, not Qhawarina estimates.'
            : 'Fuente: INEI, Encuesta Permanente de Empleo de Lima Metropolitana, a través de las series estadísticas del BCRP. Cada cifra es el promedio de tres meses y el mes que se muestra es el último de los tres. Son cifras oficiales, no estimaciones de Qhawarina.'}
          {' '}<a href="/assets/data/lima_employment.json" download className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
