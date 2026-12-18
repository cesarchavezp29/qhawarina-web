'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

interface Measured { quarter: string; poverty_rate_quarter: number; se: number; poverty_rate_annualized: number | null }
interface Estimate { quarter: string; nowcast: number; lower: number; upper: number; same_quarter_prev_year: number }
interface Data { metadata: { measured_through: string; pseudo_oos_rmse_pp: number }; measured: Measured[]; nowcast: Estimate[] }
interface Month { d: string; v: number; lo: number; hi: number }
interface Signal { months: Month[]; level: number; lo: number; hi: number; households: number; years_tested: number; gap: number; largest_past_gap: number; alert: boolean; rmse_annual: number; rmse_published: number; crisis: { year: number; signal: number; official: number; previous: number } }
interface Monthly { metadata: { year: number; national: number }; measured: Month[]; signal: Signal | null }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', TEAL = '#2B7A78';
const SERIF = 'var(--font-serif, Georgia, serif)';
/* "2025-T4" -> "2025-12": the month that closes the quarter, so that the chart can place it in time */
const closing = (q: string) => `${q.slice(0, 4)}-${String(Number(q.slice(-1)) * 3).padStart(2, '0')}`;
const label = (q: string, en: boolean) => en ? `quarter ${q.slice(-1)} of ${q.slice(0, 4)}` : `trimestre ${q.slice(-1)} de ${q.slice(0, 4)}`;

export default function TrimestralView({ data, monthly, en }: { data: Data; monthly: Monthly; en: boolean }) {
  const [view, setView] = useState<'year' | 'quarter' | 'month'>('year');
  const last = data.measured[data.measured.length - 1];
  const est = data.nowcast ?? [];
  const lastEst = est[est.length - 1];
  const sig = monthly.signal;
  const monthName = (d: string) => new Date(`${d}-15T12:00:00`).toLocaleDateString(en ? 'en-US' : 'es-PE', { month: 'long' })[en ? 'toString' : 'toLowerCase']();
  const firstEst = est[0] ? closing(est[0].quarter) : undefined;
  // "year": the average of the last four quarters, which in the fourth quarter is the poverty rate of the calendar year.
  // The estimates are of that same four-quarter figure, so they continue this line and no other.
  const points = useMemo(() => view === 'year'
    ? [...data.measured.filter(m => m.poverty_rate_annualized != null).map(m => ({ d: closing(m.quarter), v: m.poverty_rate_annualized as number })),
       ...est.map(e => ({ d: closing(e.quarter), v: e.nowcast }))]
    : view === 'month' ? monthly.measured.map(m => ({ d: m.d, v: m.v }))
    : data.measured.map(m => ({ d: closing(m.quarter), v: m.poverty_rate_quarter })), [data, est, view, monthly]);
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const n = (v: number) => num(en, v, 1);

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href="/estadisticas/pobreza" className="hover:underline">{en ? 'Poverty' : 'Pobreza'}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Poverty, quarter by quarter' : 'Pobreza, trimestre a trimestre'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {lastEst
            ? (en ? `Poverty would close ${lastEst.quarter.slice(0, 4)} at around ${n(lastEst.nowcast)}%` : `La pobreza cerraría ${lastEst.quarter.slice(0, 4)} en alrededor de ${n(lastEst.nowcast)}%`)
            : (en ? `Poverty was ${n(last.poverty_rate_annualized ?? last.poverty_rate_quarter)}% in ${last.quarter.slice(0, 4)}` : `La pobreza fue de ${n(last.poverty_rate_annualized ?? last.poverty_rate_quarter)}% en ${last.quarter.slice(0, 4)}`)}
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
          <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1 }}>{n(last.poverty_rate_annualized ?? last.poverty_rate_quarter)}%</p>
            <p className="text-[16px] mt-2">{en ? `Last figure measured by the survey: year ${last.quarter.slice(0, 4)}.` : `Último dato medido por la encuesta: año ${last.quarter.slice(0, 4)}.`}</p>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'INEI, ENAHO. It matches the official annual rate.' : 'INEI, ENAHO. Coincide con la tasa anual oficial.'}</p>
          </div>
          {lastEst && (
            <div className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
              <p style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1, color: TERRA }}>{n(lastEst.nowcast)}%</p>
              <p className="text-[16px] mt-2">{en ? `Qhawarina's estimate for ${lastEst.quarter.slice(0, 4)}. It could be between ${n(lastEst.lower)}% and ${n(lastEst.upper)}%.` : `Estimación de Qhawarina para ${lastEst.quarter.slice(0, 4)}. Podría estar entre ${n(lastEst.lower)}% y ${n(lastEst.upper)}%.`}</p>
              <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Not an official figure. The survey for this year is not out yet.' : 'No es una cifra oficial. La encuesta de este año todavía no se publica.'}</p>
            </div>
          )}
        </div>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{view === 'month' ? (en ? 'Poverty month by month' : 'La pobreza mes a mes') : en ? 'Poverty since 2004' : 'La pobreza desde 2004'}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {view === 'year'
              ? (en ? 'Each point is the average of the last four quarters. The dark line is measured by the survey. The red line is Qhawarina\u2019s estimate.' : 'Cada punto es el promedio de los últimos cuatro trimestres. La línea oscura es lo medido por la encuesta. La línea en rojo es la estimación de Qhawarina.')
              : view === 'month'
              ? (en ? 'Poverty by month of interview, smoothed so that the chance of which households were interviewed each month does not move the line.' : 'Pobreza según el mes de la entrevista, suavizada para que el azar de qué hogares tocaron cada mes no mueva la línea.')
              : (en ? 'Poverty among the households interviewed in each quarter. It moves more than the yearly figure because each quarter has fewer households.' : 'Pobreza entre los hogares entrevistados en cada trimestre. Se mueve más que la cifra anual porque cada trimestre tiene menos hogares.')}
          </p>
          <div className="flex flex-wrap gap-2 mb-4" role="group">
            <button onClick={() => setView('year')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(view === 'year')}>{en ? 'Last four quarters' : 'Últimos cuatro trimestres'}</button>
            <button onClick={() => setView('quarter')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(view === 'quarter')}>{en ? 'Each quarter' : 'Cada trimestre'}</button>
            <button onClick={() => setView('month')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(view === 'month')}>{en ? 'Each month' : 'Cada mes'}</button>
          </div>
          <LiveChart id={`pov-${view}`} points={points} en={en} dec={1} suf="%" height={330} color={INK}
            estimateFrom={view === 'year' ? firstEst : undefined} estimateColor={TERRA}
            cite={{ what: view === 'year' ? (en ? 'Monetary poverty in Peru, last four quarters' : 'Pobreza monetaria en el Perú, últimos cuatro trimestres') : view === 'quarter' ? (en ? 'Monetary poverty in Peru in the quarter' : 'Pobreza monetaria en el Perú en el trimestre') : (en ? 'Monetary poverty in Peru in the month' : 'Pobreza monetaria en el Perú en el mes'), source: en ? 'INEI, ENAHO, rates computed by Qhawarina' : 'INEI, ENAHO, tasas calculadas por Qhawarina', sourceEst: en ? 'Qhawarina, with INEI data' : 'Qhawarina, con datos del INEI', period: view === 'month' ? undefined : 'quarter' }}
            spans={view === 'month' ? [[60, en ? '5 years' : '5 años'], [120, en ? '10 years' : '10 años'], [0, en ? 'Since 2010' : 'Desde 2010']] : [[20, en ? '5 years' : '5 años'], [40, en ? '10 years' : '10 años'], [0, en ? 'Since 2004' : 'Desde 2004']]} />
        </section>

        {sig && (
          <section className="mb-14" id="hogares">
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? `What the households already interviewed in ${monthly.metadata.year} show` : `Qué muestran los hogares ya entrevistados en ${monthly.metadata.year}`}</h2>
            <p className="text-[16px] mb-6 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
              {en
                ? `INEI publishes every quarter what the households of its survey spend on food, housing, services, education and health, without saying which are poor. With those data from ${num(en, sig.households, 0)} households, Qhawarina calculates how many would be.`
                : `El INEI publica cada trimestre cuánto gastan los hogares de su encuesta en alimentos, vivienda, servicios, educación y salud, sin decir cuáles son pobres. Con esos datos de ${num(en, sig.households, 0)} hogares, Qhawarina calcula cuántos lo serían.`}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-[230px,1fr] gap-x-10 gap-y-6 items-start">
              <div className="pt-3" style={{ borderTop: `3px solid ${TEAL}` }}>
                <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1, color: TEAL }}>{n(sig.level)}%</p>
                <p className="text-[15px] mt-2">{en ? `From ${monthName(sig.months[0].d)} to ${monthName(sig.months[sig.months.length - 1].d)}. It could be between ${n(sig.lo)}% and ${n(sig.hi)}%.` : `De ${monthName(sig.months[0].d)} a ${monthName(sig.months[sig.months.length - 1].d)}. Podría estar entre ${n(sig.lo)}% y ${n(sig.hi)}%.`}</p>
              </div>
              <div className="max-w-[640px]">
                {sig.months.map(m => {
                  const x = (v: number) => `${(Math.min(Math.max(v, 10), 40) - 10) / 30 * 100}%`;
                  return (
                    <div key={m.d} className="grid grid-cols-[78px,1fr,52px] items-center gap-3 py-[6px]">
                      <span className="text-[15px]">{monthName(m.d).replace(/^./, c => c.toUpperCase())}</span>
                      <span className="relative block h-4">
                        <span className="absolute top-1/2 left-0 right-0 h-px" style={{ background: RULE }} />
                        <span className="absolute -top-1.5 -bottom-1.5 w-[2px]" style={{ left: x(monthly.metadata.national), background: TERRA }} />
                        <span className="absolute top-1/2 -translate-y-1/2 h-[7px] rounded-full" style={{ left: x(m.lo), width: `calc(${x(m.hi)} - ${x(m.lo)})`, background: '#B9D6D3' }} />
                        <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[12px] h-[12px] rounded-full" style={{ left: x(m.v), background: TEAL }} />
                      </span>
                      <span className="text-[15px] tabular-nums text-right font-bold">{n(m.v)}%</span>
                    </div>
                  );
                })}
                <div className="grid grid-cols-[78px,1fr,52px] gap-3 text-[13px] mt-1" style={{ color: SOFT }}><span /><span className="flex justify-between"><span>10%</span><span>20%</span><span>30%</span><span>40%</span></span><span /></div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-[14px]" style={{ color: SOFT }}>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-[12px] h-[12px] rounded-full" style={{ background: TEAL }} />{en ? 'Households of the month' : 'Hogares de cada mes'}</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-6 h-[7px] rounded-full" style={{ background: '#B9D6D3' }} />{en ? 'Range' : 'Rango'}</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-[2px] h-4" style={{ background: TERRA }} />{en ? `Estimate for the year, ${n(monthly.metadata.national)}%` : `Estimación para el año, ${n(monthly.metadata.national)}%`}</span>
                </div>
              </div>
            </div>
            <p className="text-[16px] mt-6 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
              {en
                ? <>{sig.alert ? `These households point to ${sig.gap < 0 ? 'less' : 'more'} poverty than Qhawarina’s estimate for the whole year, ${n(monthly.metadata.national)}%. The gap of ${n(Math.abs(sig.gap))} points is the widest in ${sig.years_tested} comparable years, so this year’s result is more uncertain than usual. ` : ''}The estimate for the year stays at {n(monthly.metadata.national)}% because it has been closer: in those years its typical error was {n(sig.rmse_published)} points and that of the households {n(sig.rmse_annual)}.</>
                : <>{sig.alert ? `Estos hogares apuntan a ${sig.gap < 0 ? 'menos' : 'más'} pobreza que la estimación de Qhawarina para todo el año, ${n(monthly.metadata.national)}%. La diferencia de ${n(Math.abs(sig.gap))} puntos es la mayor en ${sig.years_tested} años comparables, así que el resultado de este año es más incierto que de costumbre. ` : ''}La estimación para el año se mantiene en {n(monthly.metadata.national)}% porque ha acertado más. En esos años su error típico fue de {n(sig.rmse_published)} puntos y el de los hogares, de {n(sig.rmse_annual)}.</>}
            </p>
            <p className="text-[16px] mt-3 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
              {en
                ? `The households are most useful when something abrupt happens. In ${sig.crisis.year}, the year of the pandemic, they would have shown ${n(sig.crisis.signal)}% poverty months before the official figure, which was ${n(sig.crisis.official)}%. The year before it had been ${n(sig.crisis.previous)}%.`
                : `Los hogares sirven sobre todo cuando ocurre algo brusco. En ${sig.crisis.year}, el año de la pandemia, habrían mostrado una pobreza de ${n(sig.crisis.signal)}% meses antes de la cifra oficial, que fue ${n(sig.crisis.official)}%. El año anterior había sido ${n(sig.crisis.previous)}%.`}
            </p>
            <p className="text-[14px] mt-3 max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
              {en ? 'The figure of each month also moves by the chance of which households were interviewed, so one month above or below another is not news by itself.' : 'La cifra de cada mes también se mueve por el azar de qué hogares tocaron, así que un mes más alto o más bajo que otro no es noticia por sí solo.'}
            </p>
          </section>
        )}

        {est.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'The estimate, quarter by quarter' : 'La estimación, trimestre a trimestre'}</h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? 'Poverty of the last four quarters at the close of each quarter, against the same quarter a year earlier.' : 'Pobreza de los últimos cuatro trimestres al cierre de cada trimestre, frente al mismo trimestre un año antes.'}
            </p>
            {est.map(e => {
              const max = Math.max(...est.map(x => Math.max(x.upper, x.same_quarter_prev_year)));
              return (
                <div key={e.quarter} className="grid grid-cols-[minmax(0,170px),1fr] items-center gap-4 py-2.5" style={{ borderBottom: `1px solid ${RULE}` }}>
                  <span className="text-[15px]">{label(e.quarter, en).replace(/^./, c => c.toUpperCase())}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-4 rounded-r" style={{ width: `${(e.nowcast / max) * 78}%`, background: TERRA }} />
                      <span className="text-[15px] font-bold tabular-nums">{n(e.nowcast)}%</span>
                      <span className="text-[13px]" style={{ color: SOFT }}>{en ? `(${n(e.lower)} to ${n(e.upper)})` : `(${n(e.lower)} a ${n(e.upper)})`}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="h-2.5 rounded-r" style={{ width: `${(e.same_quarter_prev_year / max) * 78}%`, background: INK }} />
                      <span className="text-[13px] tabular-nums" style={{ color: SOFT }}>{n(e.same_quarter_prev_year)}% {en ? 'a year earlier, measured' : 'un año antes, medido'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en
            ? `Measured figures: INEI, National Household Survey (ENAHO), by quarter of interview, up to ${label(data.metadata.measured_through, true)}. The estimate starts from the last measured figure and moves with economic growth and inflation. For the close of a year it has been off by about ${n(data.metadata.pseudo_oos_rmse_pp)} points. `
            : `Cifras medidas: INEI, Encuesta Nacional de Hogares (ENAHO), por trimestre de entrevista, hasta el ${label(data.metadata.measured_through, false)}. La estimación parte del último dato medido y se mueve con el crecimiento económico y la inflación. Para el cierre de un año se ha equivocado en alrededor de ${n(data.metadata.pseudo_oos_rmse_pp)} puntos. `}
          <a href="/assets/data/poverty_quarterly.json" download className="font-semibold underline underline-offset-4" style={{ color: '#A9432B' }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
