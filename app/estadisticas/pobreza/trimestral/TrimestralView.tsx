'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

interface Measured { quarter: string; poverty_rate_quarter: number; se: number; poverty_rate_annualized: number | null }
interface Estimate { quarter: string; nowcast: number; lower: number; upper: number; same_quarter_prev_year: number }
interface Data { metadata: { measured_through: string; pseudo_oos_rmse_pp: number }; measured: Measured[]; nowcast: Estimate[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5';
const SERIF = 'var(--font-serif, Georgia, serif)';
/* "2025-T4" -> "2025-12": the month that closes the quarter, so that the chart can place it in time */
const closing = (q: string) => `${q.slice(0, 4)}-${String(Number(q.slice(-1)) * 3).padStart(2, '0')}`;
const label = (q: string, en: boolean) => en ? `quarter ${q.slice(-1)} of ${q.slice(0, 4)}` : `trimestre ${q.slice(-1)} de ${q.slice(0, 4)}`;

export default function TrimestralView({ data, en }: { data: Data; en: boolean }) {
  const [view, setView] = useState<'year' | 'quarter'>('year');
  const last = data.measured[data.measured.length - 1];
  const est = data.nowcast ?? [];
  const lastEst = est[est.length - 1];
  const firstEst = est[0] ? closing(est[0].quarter) : undefined;
  // "year": the average of the last four quarters, which in the fourth quarter is the poverty rate of the calendar year.
  // The estimates are of that same four-quarter figure, so they continue this line and no other.
  const points = useMemo(() => view === 'year'
    ? [...data.measured.filter(m => m.poverty_rate_annualized != null).map(m => ({ d: closing(m.quarter), v: m.poverty_rate_annualized as number })),
       ...est.map(e => ({ d: closing(e.quarter), v: e.nowcast }))]
    : data.measured.map(m => ({ d: closing(m.quarter), v: m.poverty_rate_quarter })), [data, est, view]);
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
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Poverty since 2004' : 'La pobreza desde 2004'}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {view === 'year'
              ? (en ? 'Each point is the average of the last four quarters. The solid line is measured by the survey. The dashed line is Qhawarina\u2019s estimate.' : 'Cada punto es el promedio de los últimos cuatro trimestres. La línea continua es lo medido por la encuesta. La línea punteada es la estimación de Qhawarina.')
              : (en ? 'Poverty among the households interviewed in each quarter. It moves more than the yearly figure because each quarter has fewer households.' : 'Pobreza entre los hogares entrevistados en cada trimestre. Se mueve más que la cifra anual porque cada trimestre tiene menos hogares.')}
          </p>
          <div className="flex flex-wrap gap-2 mb-4" role="group">
            <button onClick={() => setView('year')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(view === 'year')}>{en ? 'Last four quarters' : 'Últimos cuatro trimestres'}</button>
            <button onClick={() => setView('quarter')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(view === 'quarter')}>{en ? 'Each quarter' : 'Cada trimestre'}</button>
          </div>
          <LiveChart id={`pov-${view}`} points={points} en={en} dec={1} suf="%" height={330} color={INK}
            estimateFrom={view === 'year' ? firstEst : undefined} estimateColor={TERRA}
            spans={[[20, en ? '5 years' : '5 años'], [40, en ? '10 years' : '10 años'], [0, en ? 'Since 2004' : 'Desde 2004']]} />
        </section>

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
