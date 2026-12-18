import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';
// measured by quarter and current estimate (scripts/nowcast_poverty_quarterly.py)
import quarterly from '../../../public/assets/data/poverty_quarterly.json';
// measured by department and year (scripts/build_department_poverty.py)
import byDept from '../../../public/assets/data/poverty_departments.json';
// the earlier model's projection, kept only to show how it did
import old from '../../../public/assets/data/poverty_nowcast.json';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const NICE: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín', 'LA LIBERTAD': 'La Libertad', 'MADRE DE DIOS': 'Madre de Dios' };
const nice = (n: string) => NICE[n] ?? n.charAt(0) + n.slice(1).toLowerCase();

export default async function PobrezaPage() {
  const en = (await getLocale()) === 'en';
  const q = quarterly as any, D = byDept as any, O = old as any;
  const years: number[] = D.years, lastY = years[years.length - 1];
  const official: number = D.national[String(lastY)];
  const est = (q.nowcast ?? []).length ? q.nowcast[q.nowcast.length - 1] : null;      // the fourth quarter is the calendar year
  const estYear = est ? Number(est.quarter.slice(0, 4)) : null;
  const points = [...years.map(y => ({ d: String(y), v: D.national[String(y)] as number })), ...(est && estYear! > lastY ? [{ d: String(estYear), v: est.nowcast as number }] : [])];
  const order = [...D.departments].sort((a: any, b: any) => b.rates[String(lastY)] - a.rates[String(lastY)]);
  const top = order[0], second = order[1], low = order[order.length - 1];
  // the first two are told apart only if the gap is wider than the margin of the first
  const tie = top.rates[String(lastY)] - second.rates[String(lastY)] < 1.96 * top.se[String(lastY)];
  const n = (v: number) => num(en, v, 1);
  const first = years[0];
  // what was really published as a projection for the last measured year, with its date
  const past: { target_year: number; published: string; poverty_rate: number }[] = (O.past_projections ?? []).filter((p: any) => p.target_year === lastY);
  const when = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(en ? 'en-US' : 'es-PE', { month: 'long', year: 'numeric' });
  const p0 = past[0], p1 = past[past.length - 1];
  const cards = [
    { href: '/estadisticas/pobreza/trimestral', es: 'Evolución', en: 'Over time', dEs: 'La pobreza trimestre a trimestre desde 2004 y la estimación del año en curso.', dEn: 'Poverty quarter by quarter since 2004 and the estimate for the current year.' },
    { href: '/estadisticas/pobreza/mapas', es: 'Por departamento', en: 'By department',
      dEs: tie ? `${nice(top.name)} y ${nice(second.name)} tienen las tasas más altas (${n(top.rates[String(lastY)])}% y ${n(second.rates[String(lastY)])}%). ${nice(low.name)}, la más baja: ${n(low.rates[String(lastY)])}%.` : `${nice(top.name)} tiene la tasa más alta, ${n(top.rates[String(lastY)])}%. ${nice(low.name)}, la más baja: ${n(low.rates[String(lastY)])}%.`,
      dEn: tie ? `${nice(top.name)} and ${nice(second.name)} have the highest rates (${n(top.rates[String(lastY)])}% and ${n(second.rates[String(lastY)])}%). ${nice(low.name)} has the lowest: ${n(low.rates[String(lastY)])}%.` : `${nice(top.name)} has the highest rate, ${n(top.rates[String(lastY)])}%. ${nice(low.name)} has the lowest: ${n(low.rates[String(lastY)])}%.` },
    { href: '/estadisticas/pobreza/distritos', es: 'Por distrito', en: 'By district', dEs: 'Una estimación aproximada para cada distrito, con buscador y mapa.', dEn: 'A rough estimate for each district, with search and map.' },
    { href: '/estadisticas/hogares/movilidad', es: 'Entradas y salidas', en: 'Moving in and out', dEs: 'Cuántas personas salen o caen en la pobreza cada año.', dEn: 'How many people leave or fall into poverty each year.' },
  ];

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Poverty' : 'Pobreza'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? `${n(official)} of every 100 Peruvians were poor in ${lastY}` : `${n(official)} de cada 100 peruanos eran pobres en ${lastY}`}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? `In ${first} it was ${n(D.national[String(first)])}. A person is poor when their household's spending per person does not cover a basic basket of food and other needs.` : `En ${first} eran ${n(D.national[String(first)])}. Una persona es pobre cuando el gasto de su hogar por persona no alcanza para una canasta básica de alimentos y otras necesidades.`}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
          <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1 }}>{n(official)}%</p>
            <p className="text-[16px] mt-2">{en ? `Official figure for ${lastY}.` : `Cifra oficial de ${lastY}.`}</p>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>INEI, ENAHO</p>
          </div>
          {est && estYear! > lastY && (
            <div className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
              <p style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1, color: TERRA }}>{n(est.nowcast)}%</p>
              <p className="text-[16px] mt-2">{en ? `Qhawarina's estimate for ${estYear}. It could be between ${n(est.lower)}% and ${n(est.upper)}%, so it does not say whether poverty rises or falls.` : `Estimación de Qhawarina para ${estYear}. Podría estar entre ${n(est.lower)}% y ${n(est.upper)}%, así que no permite decir si la pobreza sube o baja.`}</p>
              <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? `Not official. INEI has not published the ${estYear} figure yet.` : `No es oficial. El INEI todavía no ha publicado la cifra de ${estYear}.`}</p>
            </div>
          )}
        </div>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? `Poverty since ${first}` : `La pobreza desde ${first}`}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {en ? 'Per cent of the population, year by year. The dark line is measured by the survey. The red stretch is Qhawarina’s estimate. The jump in 2020 is the pandemic.' : 'Porcentaje de la población, año por año. La línea oscura es lo medido por la encuesta. El tramo en rojo es la estimación de Qhawarina. El salto de 2020 es la pandemia.'}
          </p>
          <LiveChart id="pov-annual" interval={est && estYear!>lastY && Number.isFinite(est.lower) && Number.isFinite(est.upper) ? [est.lower,est.upper] : undefined} points={points} en={en} dec={1} suf="%" height={340} color={INK} ranges={false} estimateFrom={est && estYear! > lastY ? String(estYear) : undefined} estimateColor={TERRA}
            cite={{ what: en ? 'Monetary poverty in Peru' : 'Pobreza monetaria en el Perú', source: 'INEI, ENAHO', sourceEst: en ? 'Qhawarina, with INEI data' : 'Qhawarina, con datos del INEI' }} />
          {est && estYear!>lastY && Number.isFinite(est.lower) && Number.isFinite(est.upper) && <p className="mt-2 text-sm font-semibold" style={{color:'#9A4229'}}>
            {en?'Vertical bar · estimated range':'Barra vertical · rango estimado'} {estYear} · {n(est.lower)}% – {n(est.upper)}%
          </p>}
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {cards.map(c => (
            <Link key={c.href} href={c.href} className="block pt-4" style={{ borderTop: `3px solid ${INK}` }}>
              <p className="text-[18px] font-bold underline underline-offset-4" style={{ color: LINK }}>{en ? c.en : c.es}</p>
              <p className="text-[15px] mt-1.5" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>{en ? c.dEn : c.dEs}</p>
            </Link>
          ))}
        </div>

        {p0 && (
          <section className="mb-10 pt-4 max-w-3xl" style={{ borderTop: `1px solid ${RULE}` }}>
            <h2 className="text-[16px] font-bold mb-1">{en ? 'How earlier estimates did' : 'Qué tan cerca estuvieron las estimaciones anteriores'}</h2>
            <p className="text-[15px]" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
              {en
                ? `For ${lastY}, Qhawarina projected ${n(p0.poverty_rate)}% in ${when(p0.published)}${p1 !== p0 ? ` and changed it to ${n(p1.poverty_rate)}% in ${when(p1.published)}` : ''}. INEI then measured ${n(official)}%, ${n(Math.abs(official - p1.poverty_rate))} points ${p1.poverty_rate < official ? 'above' : 'below'} the last projection. That model has been replaced by the one used for the current estimate.`
                : `Para ${lastY}, Qhawarina proyectó ${n(p0.poverty_rate)}% en ${when(p0.published)}${p1 !== p0 ? ` y la cambió a ${n(p1.poverty_rate)}% en ${when(p1.published)}` : ''}. El INEI midió después ${n(official)}%, ${n(Math.abs(official - p1.poverty_rate))} puntos por ${p1.poverty_rate < official ? 'encima' : 'debajo'} de la última proyección. Ese modelo fue reemplazado por el que se usa para la estimación vigente.`}
            </p>
          </section>
        )}

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI, National Household Survey (ENAHO). Qhawarina computes the rates from the survey files; the national figures match the official ones every year. ' : 'Fuente: INEI, Encuesta Nacional de Hogares (ENAHO). Qhawarina calcula las tasas con los archivos de la encuesta; las cifras nacionales coinciden con las oficiales todos los años. '}
          <Link href="/metodologia/pobreza" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Methodological note' : 'Nota metodológica'}</Link>{' · '}
          <a href="/assets/data/poverty_departments.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
