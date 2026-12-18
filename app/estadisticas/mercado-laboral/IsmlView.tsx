'use client';

import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';

interface Data {
  metadata: { version: string; vintage: string; information_date: string };
  weeks: string[]; values: number[];
  latest: { week_start: string; week_end: string; value: number; last_official: Record<string, string> };
}
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const MEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const day = (iso: string, en: boolean, year = true) => {
  const [y, m, d] = iso.split('-').map(Number);
  return en ? `${MEN[m - 1]} ${d}${year ? `, ${y}` : ''}` : `${d} de ${MES[m - 1]}${year ? ` de ${y}` : ''}`;
};
const month = (ym: string, en: boolean) => {
  const [y, m] = ym.split('-').map(Number);
  return en ? `${MEN[m - 1]} ${y}` : `${MES[m - 1]} de ${y}`;
};

export default function IsmlView({ data, en }: { data: Data; en: boolean }) {
  const L = data.latest;
  const points = data.weeks.map((d, i) => ({ d, v: data.values[i] })).filter(p => p.d >= '2023-01-01');
  const sameYear = L.week_start.slice(0, 4) === L.week_end.slice(0, 4);
  const week = en ? `Week of ${day(L.week_start, en, !sameYear)} to ${day(L.week_end, en)}`
    : `Semana del ${day(L.week_start, en, !sameYear)} al ${day(L.week_end, en)}`;
  const lo = L.last_official;
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Employment · Peru' : 'Empleo · Perú'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Weekly Labour Market Indicator' : 'Indicador Semanal del Mercado Laboral'}
        </h1>
        <p className="text-[17px] mb-6 max-w-2xl" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>
          {en ? 'It sums up the conditions of the Peruvian labour market in a weekly reading built from official statistics.'
            : 'Resume las condiciones del mercado laboral peruano en una lectura semanal construida a partir de estadísticas oficiales.'}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-4 mb-1">
          <span style={{ fontFamily: SERIF, fontSize: 'clamp(3.5rem, 10vw, 6rem)', lineHeight: 1 }}>{num(en, L.value, 1)}</span>
          <span className="text-[17px]" style={{ color: '#3A3D4A' }}>
            {en ? `points. The 2023–2025 average is 100: above 100, conditions are better than in that period.`
              : `puntos. El promedio 2023–2025 es 100: por encima de 100, las condiciones son mejores que en ese periodo.`}
          </span>
        </div>
        <p className="text-[14px] mb-10" style={{ color: SOFT }}>{week}. {en ? `Information available on ${day(data.metadata.information_date, en)}.` : `Información disponible al ${day(data.metadata.information_date, en)}.`}</p>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'The indicator week by week since 2023' : 'El indicador semana a semana desde 2023'}</h2>
          <p className="text-[15px] mb-4" style={{ color: SOFT }}>
            {en ? 'Each point is a week, dated by the Sunday it starts. Move over the chart to see each week.'
              : 'Cada punto es una semana, con la fecha del domingo en que empieza. Pasa el cursor por el gráfico para ver cada semana.'}
          </p>
          <LiveChart id="isml" points={points} en={en} dec={1} height={340}
            cite={{ what: en ? 'Labour market indicator of Qhawarina (2023–2025 average = 100)' : 'Indicador semanal del mercado laboral de Qhawarina (promedio 2023–2025 = 100)', source: en ? 'Qhawarina, with online job postings' : 'Qhawarina, con avisos de empleo en línea', period: 'week' }}
            refLine={{ v: 100, label: en ? '2023–2025 average = 100' : 'Promedio 2023–2025 = 100' }}
            spans={[[52, en ? '1 year' : '1 año'], [156, en ? '3 years' : '3 años'], [0, en ? 'Since 2023' : 'Desde 2023']]} />
          <p className="text-[14px] mt-3 max-w-3xl" style={{ color: INK, lineHeight: 1.6 }}>
            {en ? 'The values of the latest weeks can change when new official data are published.'
              : 'Los valores de las últimas semanas pueden cambiar cuando se publiquen nuevos datos oficiales.'}
          </p>
        </section>

        <section className="mb-12 max-w-3xl">
          <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'How to read it' : 'Cómo leerlo'}</h2>
          <p className="text-[16px] mb-3" style={{ lineHeight: 1.6 }}>
            {en ? 'The indicator combines four official monthly series: hiring expectations of firms, formal private employment on payroll, unemployment in Lima and adequate employment in Lima. A statistical model turns them into one weekly reading. A value above 100 means that conditions are better than the 2023–2025 average, not necessarily that the labour market is improving right now. To see whether it is improving, compare the latest weeks with the previous ones.'
              : 'El indicador combina cuatro series oficiales mensuales: las expectativas de contratación de las empresas, el empleo formal privado en planilla, el desempleo en Lima y el empleo adecuado en Lima. Un modelo estadístico las convierte en una sola lectura semanal. Un valor por encima de 100 significa que las condiciones son mejores que el promedio 2023–2025, no necesariamente que el mercado laboral esté mejorando ahora. Para saber si mejora, compara las últimas semanas con las anteriores.'}
          </p>
          <p className="text-[16px]" style={{ lineHeight: 1.6 }}>
            {en ? `The official figures arrive with a delay. In this edition, the latest data are hiring expectations for ${month(lo.hiring, en)}, formal employment for ${month(lo.payroll, en)}, and unemployment and adequate employment in Lima for ${month(lo.unemp, en)}. For the weeks after them, the reading comes from the model, so it moves slowly towards its average and is revised when each new figure arrives. It is updated every Friday.`
              : `Las cifras oficiales llegan con retraso. En esta edición, los últimos datos son las expectativas de contratación de ${month(lo.hiring, en)}, el empleo formal de ${month(lo.payroll, en)}, y el desempleo y el empleo adecuado en Lima de ${month(lo.unemp, en)}. Para las semanas posteriores, la lectura viene del modelo: por eso se mueve despacio hacia su promedio y se revisa cuando llega cada cifra nueva. Se actualiza cada viernes.`}
          </p>
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Sources: BCRP and INEI. Prepared by Qhawarina. Model version ' : 'Fuentes: BCRP e INEI. Elaboración: Qhawarina. Versión del modelo '}{data.metadata.version}.{' '}
          <Link href="/metodologia/mercado-laboral" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Methodological note' : 'Nota metodológica'}</Link>
          {' · '}
          <a href="/assets/data/isml.json" download className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
