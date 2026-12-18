import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { num } from '../../lib/fmt';
import PairBars from '../components/PairBars';
// Built every night by scripts/export_web_data.py: official quarterly growth and Qhawarina's estimate of the current quarter.
import data from '../../../public/assets/data/gdp_nowcast.json';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';

export default async function PBIPage() {
  const en = (await getLocale()) === 'en';
  const d = data as any;
  const off = (d.quarterly_series as { quarter: string; official: number | null }[]).filter(r => r.official != null) as { quarter: string; official: number }[];
  const last = off[off.length - 1];
  const target: string = d.nowcast.target_period, est: number = d.nowcast.value;
  const pending = !off.some(r => r.quarter === target);
  const known: number = d.metadata?.official_months_in_quarter ?? 0;
  const bt = d.backtest_metrics ?? {};
  const typical: number | undefined = bt.by_official_months?.[String(known)];
  const q = (s: string, e: boolean) => e ? `quarter ${s.slice(-1)} of ${s.slice(0, 4)}` : `trimestre ${s.slice(-1)} de ${s.slice(0, 4)}`;
  const n = (v: number) => num(en, v, 1);
  // the record of past quarters is rebuilt with no official month of the quarter known: the same footing as an
  // estimate made before any month is out. With months already published the typical miss is smaller (stated in the text).
  const rows = (d.recent_quarters as { quarter: string; official: number | null; nowcast: number | null }[]).slice(-9)
    .map(r => ({ label: `${en ? 'Q' : 'T'}${r.quarter.slice(-1)} ${r.quarter.slice(2, 4)}`, official: r.official, estimate: r.nowcast, pending: r.official == null }));
  const monthsWord = (k: number, e: boolean) => k === 0 ? (e ? 'no month of the quarter published by INEI' : 'ningún mes del trimestre publicado por el INEI') : k === 1 ? (e ? 'one month of the quarter published' : 'un mes del trimestre publicado') : (e ? 'two months of the quarter published' : 'dos meses del trimestre publicados');
  // monthly GDP: each month that has ended and INEI has not yet published (INEI publishes about 45 days after)
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mname = (s: string, e: boolean) => `${(e ? MON : MES)[Number(s.slice(5, 7)) - 1]}${e ? ' ' : ' de '}${s.slice(0, 4)}`;
  const ml = d.monthly ?? {};
  const mest: { month: string; value: number; days_after: number; typical_miss: number | null }[] = ml.estimates ?? [];
  const mrec = ((ml.record ?? []) as { month: string; official: number; estimate: number }[])
    .map(r => ({ label: `${(en ? MON : MES)[Number(r.month.slice(5, 7)) - 1].slice(0, 3)} ${r.month.slice(2, 4)}`, official: r.official, estimate: r.estimate, pending: false }));
  const mrecMiss = mrec.length ? mrec.reduce((a, r) => a + Math.abs(r.estimate - r.official), 0) / mrec.length : null;
  const cards = [
    { href: '/estadisticas/pbi/graficos', es: 'Evolución', en: 'Over time', dEs: 'El crecimiento trimestre a trimestre desde 2004.', dEn: 'Growth quarter by quarter since 2004.' },
    { href: '/estadisticas/pbi/sectores', es: 'Sectores', en: 'Sectors', dEs: 'Qué sectores crecen y cuáles caen: construcción, minería, pesca, servicios y los demás.', dEn: 'Which sectors grow and which fall: construction, mining, fishing, services and the rest.' },
    { href: '/estadisticas/pbi/mapas', es: 'Departamentos', en: 'Departments', dEs: 'Crecimiento, electricidad, crédito e impuestos en cada departamento.', dEn: 'Growth, electricity, credit and taxes in each department.' },
  ];

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Economic growth' : 'Crecimiento de la economía'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {pending
            ? (en ? `The economy would grow ${n(est)}% in the ${q(target, true)}` : `La economía crecería ${n(est)}% en el ${q(target, false)}`)
            : (en ? `The economy grew ${n(last.official)}% in the ${q(last.quarter, true)}` : `La economía creció ${n(last.official)}% en el ${q(last.quarter, false)}`)}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? `In the ${q(last.quarter, true)} it grew ${n(last.official)}%, according to INEI. Growth is measured against the same quarter a year before.` : `En el ${q(last.quarter, false)} creció ${n(last.official)}%, según el INEI. El crecimiento se mide frente al mismo trimestre un año antes.`}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
          {pending && (
            <div className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
              <p style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1, color: TERRA }}>{n(est)}%</p>
              <p className="text-[16px] mt-2">{en ? `Qhawarina's estimate for the ${q(target, true)}, with ${monthsWord(known, true)}.` : `Estimación de Qhawarina para el ${q(target, false)}, con ${monthsWord(known, false)}.`}</p>
              {typical != null && <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? `At this point of a quarter it has been off by ${n(typical)} points on average. Not official.` : `A esta altura de un trimestre se ha alejado ${n(typical)} puntos en promedio. No es oficial.`}</p>}
            </div>
          )}
          <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1 }}>{n(last.official)}%</p>
            <p className="text-[16px] mt-2">{en ? `Official figure for the ${q(last.quarter, true)}.` : `Cifra oficial del ${q(last.quarter, false)}.`}</p>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>INEI</p>
          </div>
        </div>

        {mest.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Month by month' : 'Mes a mes'}</h2>
            <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? 'INEI publishes the growth of each month about 45 days after it ends. Until then, Qhawarina estimates it from electricity use, production by sector and other data that come out earlier.'
                : 'El INEI publica el crecimiento de cada mes unos 45 días después de que termina. Mientras tanto, Qhawarina lo estima con el consumo de electricidad, la producción de cada sector y otros datos que salen antes.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
              {mest.map(m => (
                <div key={m.month} className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
                  <p style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1, color: TERRA }}>{n(m.value)}%</p>
                  <p className="text-[16px] mt-2">{en ? `Estimated growth in ${mname(m.month, true)}, against the same month a year before.` : `Crecimiento estimado de ${mname(m.month, false)}, frente al mismo mes del año anterior.`}</p>
                  {m.typical_miss != null && <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? `${m.days_after} days after the month ended, the estimate has been off by ${n(m.typical_miss)} points on average. Not official.` : `A ${m.days_after} días del cierre del mes, la estimación se ha alejado ${n(m.typical_miss)} puntos en promedio. No es oficial.`}</p>}
                </div>
              ))}
            </div>
            {mrec.length > 0 && (
              <>
                <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
                  {en
                    ? `Each month against INEI's first figure. The estimate is what the current method would have said 26 days after the month ended; it is a reconstruction, not a record of what was published then.${mrecMiss != null ? ` Over these months it was off by ${n(mrecMiss)} points on average.` : ''}`
                    : `Cada mes frente a la primera cifra del INEI. La estimación es lo que el método actual habría dicho 26 días después del cierre del mes; es una reconstrucción, no un registro de lo publicado entonces.${mrecMiss != null ? ` En estos meses se alejó ${n(mrecMiss)} puntos en promedio.` : ''}`}
                </p>
                <PairBars rows={mrec} en={en} dec={2} aria={en ? 'Official monthly growth and Qhawarina estimate' : 'Crecimiento mensual oficial y estimación de Qhawarina'} />
              </>
            )}
          </section>
        )}

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'How the estimate has done' : 'Cómo le ha ido a la estimación'}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {en
              ? `Growth in each quarter. For past quarters the estimate is what the current method would have said before INEI published any month of that quarter: the same footing as an estimate made at the start of a quarter. It is a reconstruction, not a record of what was published then.${bt.by_official_months ? ` The typical miss falls as months come out: ${n(bt.by_official_months['0'])} points with none, ${n(bt.by_official_months['1'])} with one, ${n(bt.by_official_months['2'])} with two.` : ''}`
              : `Crecimiento en cada trimestre. Para los trimestres pasados, la estimación es lo que el método actual habría dicho antes de que el INEI publicara algún mes de ese trimestre: el mismo punto de partida que una estimación hecha al comienzo de un trimestre. Es una reconstrucción, no un registro de lo publicado entonces.${bt.by_official_months ? ` El error típico baja a medida que salen los meses: ${n(bt.by_official_months['0'])} puntos con ninguno, ${n(bt.by_official_months['1'])} con uno, ${n(bt.by_official_months['2'])} con dos.` : ''}`}
          </p>
          <PairBars rows={rows} en={en} dec={2} aria={en ? 'Official quarterly growth and Qhawarina estimate' : 'Crecimiento trimestral oficial y estimación de Qhawarina'} />
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          {cards.map(c => (
            <Link key={c.href} href={c.href} className="block pt-4" style={{ borderTop: `3px solid ${INK}` }}>
              <p className="text-[18px] font-bold underline underline-offset-4" style={{ color: LINK }}>{en ? c.en : c.es}</p>
              <p className="text-[15px] mt-1.5" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>{en ? c.dEn : c.dEs}</p>
            </Link>
          ))}
        </div>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI, quarterly gross domestic product, through the Central Bank. Estimate: Qhawarina. ' : 'Fuente: INEI, producto bruto interno trimestral, vía Banco Central. Estimación: Qhawarina. '}
          <Link href="/metodologia#pbi" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'How it is made' : 'Cómo se hace'}</Link>{' · '}
          <a href="/assets/data/pbi_trimestral.csv" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
