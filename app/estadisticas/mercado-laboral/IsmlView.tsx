'use client';

import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';
import { InputsFigure, RevisionsFigure, ValidationFigure } from '../../metodologia/mercado-laboral/NoteFigures';

interface Data {
  metadata: { version: string; vintage: string; information_date: string };
  weeks: string[]; values: number[];
  latest: { week_start: string; week_end: string; value: number; margin90?: [number, number]; last_official: Record<string, string> };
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

const H2 = { fontFamily: SERIF, fontSize: '1.6rem' }, TEXT = { lineHeight: 1.6, maxWidth: 1200 };

export default function IsmlView({ data, figures, en }: { data: Data; figures: any; en: boolean }) {
  const L = data.latest;
  const points = data.weeks.map((d, i) => ({ d, v: data.values[i] })).filter(p => p.d >= '2023-01-01');
  const sameYear = L.week_start.slice(0, 4) === L.week_end.slice(0, 4);
  const week = en ? `Week of ${day(L.week_start, en, !sameYear)} to ${day(L.week_end, en)}`
    : `Semana del ${day(L.week_start, en, !sameYear)} al ${day(L.week_end, en)}`;
  const lo = L.last_official;
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16 [&_p]:!max-w-[1200px]">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Employment · Peru' : 'Empleo · Perú'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Weekly Labour Market Indicator' : 'Indicador Semanal del Mercado Laboral'}
        </h1>
        <p className="text-[17px] mb-6" style={{ color: '#3A3D4A', lineHeight: 1.5, maxWidth: 1200 }}>
          {en ? 'It sums up the conditions of the Peruvian labour market in a weekly reading built from official statistics.'
            : 'Resume las condiciones del mercado laboral peruano en una lectura semanal construida a partir de estadísticas oficiales.'}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-4 mb-1">
          <span style={{ fontFamily: SERIF, fontSize: 'clamp(3.5rem, 10vw, 6rem)', lineHeight: 1 }}>{num(en, L.value, 1)}</span>
          <span className="text-[17px]" style={{ color: '#3A3D4A' }}>
            {en ? `points. The average of the indicator between 2023 and 2025 is 100.`
              : `puntos. El promedio del indicador entre 2023 y 2025 es 100.`}
          </span>
        </div>
        {L.margin90 && <p className="text-[16px] mb-1" style={{ color: INK, ...TEXT }}>
          {en ? `The margin of this reading goes from ${num(en, L.margin90[0], 1)} to ${num(en, L.margin90[1], 1)} points. `
            : `El margen de esta lectura va de ${num(en, L.margin90[0], 1)} a ${num(en, L.margin90[1], 1)} puntos. `}
          {L.margin90[0] <= 100 && L.margin90[1] >= 100 && (en ? 'It includes 100, so it is not certain that conditions are better or worse than the average.'
            : 'Incluye el 100, así que no se puede asegurar que las condiciones sean mejores o peores que el promedio.')}
        </p>}
        <p className="text-[14px] mb-10" style={{ color: SOFT }}>{week}. {en ? `Information available on ${day(data.metadata.information_date, en)}.` : `Información disponible al ${day(data.metadata.information_date, en)}.`}</p>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'The indicator week by week since 2023' : 'El indicador semana a semana desde 2023'}</h2>
          <p className="text-[15px] mb-4" style={{ color: SOFT }}>
            {en ? 'Each point is a week, dated by the Sunday it starts. Move over the chart to see each week.'
              : 'Cada punto es una semana, con la fecha del domingo en que empieza. Pasa el cursor por el gráfico para ver cada semana.'}
          </p>
          <LiveChart id="isml" points={points} en={en} dec={1} height={340}
            cite={{ what: en ? 'Labour market indicator of Qhawarina (2023–2025 average = 100)' : 'Indicador semanal del mercado laboral de Qhawarina (promedio 2023–2025 = 100)', source: en ? 'Qhawarina, with data from BCRP and INEI' : 'Qhawarina, con datos del BCRP y el INEI', period: 'week' }}
            refLine={{ v: 100, label: en ? '2023–2025 average = 100' : 'Promedio 2023–2025 = 100' }}
            spans={[[52, en ? '1 year' : '1 año'], [156, en ? '3 years' : '3 años'], [0, en ? 'Since 2023' : 'Desde 2023']]} />
          <p className="text-[16px] mt-3" style={{ color: INK, ...TEXT }}>
            {en ? 'The values of the latest weeks can change when new official data are published.'
              : 'Los valores de las últimas semanas pueden cambiar cuando se publiquen nuevos datos oficiales.'}
          </p>
        </section>

        <section className="mb-12" style={{ maxWidth: 1200 }}>
          <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'How to read it' : 'Cómo leerlo'}</h2>
          <p className="text-[16px] mb-3" style={{ lineHeight: 1.6 }}>
            {en ? 'The indicator combines four official monthly series: hiring expectations of firms, formal private employment on payroll, unemployment in Lima and adequate employment in Lima. A statistical model turns them into one weekly reading. The higher the indicator, the more favourable the job conditions it estimates. To know whether the difference from the average is clear, look at the margin too. A reading of 103 does not mean that employment grew by 3%.'
              : 'El indicador combina cuatro series oficiales mensuales: las expectativas de contratación de las empresas, el empleo formal privado en planilla, el desempleo en Lima y el empleo adecuado en Lima. Un modelo estadístico las convierte en una sola lectura semanal. Cuanto más alto es el indicador, más favorables son las condiciones laborales que estima. Para saber si la diferencia con el promedio es clara, hay que mirar también el margen. Una lectura de 103 no significa que el empleo haya crecido 3%.'}
          </p>
          <p className="text-[16px]" style={{ lineHeight: 1.6 }}>
            {en ? `The official figures arrive with a delay. In this edition, the latest data are hiring expectations for ${month(lo.hiring, en)}, formal employment for ${month(lo.payroll, en)}, and unemployment and adequate employment in Lima for ${month(lo.unemp, en)}. For the weeks after them, the reading comes from the model, so it moves slowly towards its average and is revised when each new figure arrives. It is updated every Friday.`
              : `Las cifras oficiales llegan con retraso. En esta edición, los últimos datos son las expectativas de contratación de ${month(lo.hiring, en)}, el empleo formal de ${month(lo.payroll, en)}, y el desempleo y el empleo adecuado en Lima de ${month(lo.unemp, en)}. Para las semanas posteriores, la lectura viene del modelo: por eso se mueve despacio hacia su promedio y se revisa cuando llega cada cifra nueva. Se actualiza cada viernes.`}
          </p>
        </section>

        <section className="mb-12">
          <h2 className="mb-2" style={H2}>{en ? 'The four official figures behind it' : 'Las cuatro cifras oficiales que usa'}</h2>
          <p className="text-[16px]" style={TEXT}>
            {en ? 'The indicator moves mainly with formal private employment. With that figure alone its history would be almost the same. The two figures of Lima are published earlier. In 2023 and 2024, the first estimate of each week changed less afterwards when we used the four figures than when we used formal employment alone. Since 2025 there is almost no difference.'
              : 'El indicador se mueve sobre todo con el empleo formal privado. Con esa cifra sola, su historia sería casi la misma. Las dos cifras de Lima se publican antes. En 2023 y 2024, la primera estimación de cada semana cambió menos después cuando usamos las cuatro cifras que cuando usamos solo el empleo formal. Desde 2025 casi no hay diferencia.'}
          </p>
          <InputsFigure f={figures.inputs} en={en} />
        </section>

        <section className="mb-12">
          <h2 className="mb-2" style={H2}>{en ? 'Does it match what happens to jobs in the whole country?' : '¿Coincide con lo que pasa con el empleo en todo el país?'}</h2>
          <p className="text-[16px]" style={TEXT}>
            {en ? 'In quarters when the indicator is higher, employment outside Lima tends to do better and unemployment tends to fall. There are only 15 quarters, so this shows the general direction over the years and does not prove that each weekly change is right.'
              : 'En los trimestres en que el indicador está más alto, al empleo fuera de Lima le suele ir mejor y el desempleo suele bajar. Son solo 15 trimestres, así que esto muestra la dirección general a lo largo de los años y no prueba que cada cambio semanal sea correcto.'}
          </p>
          <ValidationFigure f={figures.validation} en={en} />
        </section>

        <section className="mb-12">
          <h2 className="mb-2" style={H2}>{en ? 'How much a reading changes after it is published' : 'Cuánto cambia una lectura después de publicarse'}</h2>
          <p className="text-[16px]" style={TEXT}>
            {en ? 'The first reading of a week is made before most of the official figures about it exist. It typically changes by around four points over the following months. After about eleven weeks it barely moves.'
              : 'La primera lectura de una semana se hace antes de que existan casi todas las cifras oficiales sobre ella. Lo típico es que cambie unos cuatro puntos en los meses siguientes. Después de unas once semanas casi no se mueve.'}
          </p>
          <RevisionsFigure f={figures.revisions} en={en} />
          <p className="text-[16px]" style={TEXT}>
            <a href="/assets/papers/isml_peru.pdf" target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: '#A9432B' }}>{en ? 'Read the paper with the model, the tables and the results (PDF)' : 'Leer el paper con el modelo, las tablas y los resultados (PDF, en inglés)'}</a>
          </p>
        </section>

        <p className="text-[14px]" style={{ color: SOFT, ...TEXT }}>
          {en ? 'Sources: BCRP and INEI. Prepared by Qhawarina. Model version ' : 'Fuentes: BCRP e INEI. Elaboración: Qhawarina. Versión del modelo '}{data.metadata.version}.{' '}
          <Link href="/metodologia/mercado-laboral" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Methodological note' : 'Nota metodológica'}</Link>
          {' · '}
          <a href="/assets/data/isml.json" download className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
