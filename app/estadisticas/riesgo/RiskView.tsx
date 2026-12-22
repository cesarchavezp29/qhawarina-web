'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';

type Key = 'irp' | 'ire';
type Reading = { date: string; irp: number; ire: number };
interface Data {
  metadata: { news: number; outlets: number };
  latest: Reading; week_before: Reading;
  dates: string[]; irp: number[]; ire: number[]; irp_7d: (number | null)[]; ire_7d: (number | null)[];
}
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#2A9D8F', RULE = '#E4DED5';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const MEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (iso: string, en: boolean) => {
  const [y, m, d] = iso.split('-').map(Number);
  return en ? `${MEN[m - 1]} ${d}, ${y}` : `${d} de ${MES[m - 1]} de ${y}`;
};

/* The days that stand out, checked one by one against the news of the day. Written by hand: nothing here is generated. */
const MARKS: Record<Key, { d: string; es: string; en: string; dx?: number; dy?: number }[]> = {
  irp: [
    { d: '2026-03-17', es: 'Cae el gabinete Miralles', en: 'Miralles cabinet falls', dx: 22 },
    { d: '2026-04-12', es: 'Fallas en la elección', en: 'Election-day failures', dx: -40 },
    { d: '2026-04-22', es: 'Renuncias por los F-16', en: 'Resignations over the F-16s', dx: 60 },
    { d: '2026-09-20', es: 'Asesinato de Susy Aponte', en: 'Murder of Susy Aponte' },
    { d: '2026-12-10', es: 'Moción contra el canciller', en: 'Motion against the foreign minister', dx: -40 },
  ],
  ire: [
    { d: '2026-03-09', es: 'Crisis del gas de Camisea', en: 'Camisea gas crisis', dx: 110, dy: 16 },
    { d: '2026-08-17', es: 'Inundaciones en Lima Sur', en: 'Floods in southern Lima' },
    { d: '2026-12-11', es: 'Bloqueos mineros y El Niño', en: 'Mining blockades and El Niño', dx: -40 },
  ],
};

const level = (v: number, en: boolean) =>
  v >= 150 ? (en ? 'well above its average' : 'muy por encima de su promedio')
    : v >= 110 ? (en ? 'above its average' : 'por encima de su promedio')
    : v > 90 ? (en ? 'close to its average' : 'cerca de su promedio')
    : (en ? 'below its average' : 'por debajo de su promedio');

export default function RiskView({ data, en }: { data: Data; en: boolean }) {
  const [daily, setDaily] = useState(false);
  const { latest: L, week_before: B } = data;
  const move = (k: Key) => {
    const a = Math.round(B[k]), b = Math.round(L[k]);
    if (Math.abs(b - a) < 10) return en ? `A week earlier it was at ${num(en, a)}, almost the same.` : `Una semana antes estaba en ${num(en, a)}, casi igual.`;
    return en ? `It ${b > a ? 'rose' : 'fell'} from ${num(en, a)} a week earlier.` : `${b > a ? 'Subió' : 'Bajó'} desde ${num(en, a)}, donde estaba una semana antes.`;
  };
  const points = (k: Key) => {
    const v = daily ? data[k] : data[`${k}_7d`];
    return data.dates.map((d, i) => ({ d, v: v[i] as number })).filter(p => p.v != null);
  };
  const S = {
    ire: { color: TEAL, title: en ? 'Economic risk' : 'Riesgo económico', code: en ? 'Economic risk index (IRE)' : 'Índice de riesgo económico (IRE)',
      what: en ? 'News about threats or damage to economic activity: disasters that halt production, blockades, shortages, sharp price rises.'
        : 'Noticias sobre amenazas o daños a la actividad económica: desastres que frenan la producción, bloqueos, desabastecimiento, alzas fuertes de precios.',
      peaks: en ? 'Day by day, the highest reading since March came on March 9, 2026, in the supply crisis that followed the break of the Camisea gas pipeline. It rose again on August 17 with the floods in southern Lima and the landslides in the south of the country, and in December with the floods in Piura, the mining blockades and El Niño.'
        : 'Día por día, el valor más alto desde marzo fue el 9 de marzo de 2026, en la crisis de abastecimiento que siguió a la rotura del gasoducto de Camisea. Volvió a subir el 17 de agosto, con las inundaciones en Lima Sur y los huaicos en el sur del país, y en diciembre, con las inundaciones en Piura, los bloqueos mineros y El Niño.' },
    irp: { color: TERRA, title: en ? 'Political risk' : 'Riesgo político', code: en ? 'Political risk index (IRP)' : 'Índice de riesgo político (IRP)',
      what: en ? 'News about clashes between institutions, cabinet crises, censure motions, regional strikes, disputed elections or violence against authorities and candidates.'
        : 'Noticias sobre choques entre instituciones, crisis de gabinete, mociones de censura, paros regionales, elecciones cuestionadas o violencia contra autoridades y candidatos.',
      peaks: en ? 'Day by day, the highest reading was on April 22, 2026, with the resignations over the purchase of the F-16 aircraft, ten days after the failures on election day. It also rose on March 17, when the Miralles cabinet fell, on September 20, after the murder of the candidate Susy Aponte, and on December 10, with the mining strike and the motion to censure foreign minister Carlos Espá, which Congress rejected the next day.'
        : 'Día por día, el valor más alto fue el 22 de abril de 2026, con las renuncias por la compra de los aviones F-16, diez días después de las fallas en la jornada electoral. También subió el 17 de marzo, cuando cayó el gabinete Miralles, el 20 de setiembre, tras el asesinato de la candidata Susy Aponte, y el 10 de diciembre, con el paro minero y la moción de censura contra el canciller Carlos Espá, que el Congreso rechazó al día siguiente.' },
  };
  const order: Key[] = ['ire', 'irp'];
  const H2 = { fontFamily: SERIF, fontSize: '1.6rem' };
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'News · Peru · Experimental' : 'Noticias · Perú · Experimental'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Political and economic risk in the news' : 'Riesgo político y económico en las noticias'}
        </h1>
        <p className="text-[17px] mb-8 max-w-2xl" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>
          {en ? 'How much risk Peruvian news describes each day. In both indices, 100 is the average from March to November 2026 and 200 is twice as much.'
            : 'Cuánto riesgo describen cada día las noticias del Perú. En los dos índices, 100 es el promedio de marzo a noviembre de 2026 y 200 es el doble.'}
        </p>

        <div className="grid md:grid-cols-2 gap-x-12 gap-y-8 mb-3 max-w-[1200px]">
          {order.map(k => (
            <div key={k} className="pt-4" style={{ borderTop: `3px solid ${S[k].color}` }}>
              <p className="text-[17px] font-bold">{S[k].title}</p>
              <div className="flex flex-wrap items-baseline gap-x-4">
                <span style={{ fontFamily: SERIF, fontSize: 'clamp(3.5rem, 9vw, 5.5rem)', lineHeight: 1.05 }}>{num(en, Math.round(L[k]))}</span>
                <span className="text-[17px]" style={{ color: '#3A3D4A' }}>{level(L[k], en)}</span>
              </div>
              <p className="text-[15px]" style={{ color: '#3A3D4A' }}>{move(k)}</p>
            </div>
          ))}
        </div>
        <p className="text-[14px] mb-10" style={{ color: SOFT }}>{en ? `Average of the seven days to ${day(L.date, en)}.` : `Promedio de los siete días hasta el ${day(L.date, en)}.`}</p>

        <div className="flex flex-wrap items-center gap-2 mb-6 text-[15px]" role="group" aria-label={en ? 'What the charts show' : 'Qué muestran los gráficos'}>
          <span style={{ color: SOFT }}>{en ? 'Show' : 'Mostrar'}</span>
          {[false, true].map(v => (
            <button key={String(v)} aria-pressed={daily === v} onClick={() => setDaily(v)} className="text-sm px-3 py-1.5 rounded-full font-semibold transition-colors"
              style={{ background: daily === v ? INK : 'transparent', color: daily === v ? 'white' : SOFT, border: `1px solid ${daily === v ? INK : RULE}` }}>
              {v ? (en ? 'Each day' : 'Cada día') : (en ? 'Seven-day average' : 'Promedio de siete días')}
            </button>
          ))}
        </div>

        {order.map(k => (
          <section key={k} className="mb-12">
            <h2 className="mb-1" style={H2}>{S[k].code}</h2>
            <p className="text-[15px] mb-4 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>{S[k].what}</p>
            <LiveChart key={`${k}${daily}`} id={k === 'irp' ? 'riesgo-politico' : 'riesgo-economico'} points={points(k)} en={en} dec={0} height={340} color={S[k].color}
              marks={!daily ? undefined : MARKS[k].map(m => ({ d: m.d, label: en ? m.en : m.es, dx: m.dx, dy: m.dy }))}
              refLine={{ v: 100, label: en ? '100, average' : '100, media', margin: true }}
              spans={[[0, en ? 'Since March' : 'Desde marzo'], [90, en ? '3 months' : '3 meses'], [30, en ? '1 month' : '1 mes']]} />
            <p className="text-[16px] mt-4 max-w-3xl" style={{ lineHeight: 1.6 }}>{S[k].peaks}</p>
          </section>
        ))}

        <section className="mb-10 max-w-3xl">
          <h2 className="mb-2" style={H2}>{en ? 'How to read it' : 'Cómo leerlo'}</h2>
          <p className="text-[16px] mb-3" style={{ lineHeight: 1.6 }}>
            {en ? 'The indices measure what the news reports, not the probability that something will happen. A reading of 200 means that the news describes twice as much risk as on average, not that a crisis is twice as likely. Each index is compared with its own average, so one cannot be compared with the other: 150 in economics and 75 in politics does not mean that economic risk is twice as large as political risk.'
              : 'Los índices miden lo que cuentan las noticias, no la probabilidad de que algo ocurra. Un valor de 200 significa que las noticias describen el doble de riesgo que en promedio, no que una crisis sea el doble de probable. Cada índice se compara con su propio promedio, así que no se comparan entre sí: 150 en economía y 75 en política no quiere decir que el riesgo económico sea el doble del político.'}
          </p>
          <p className="text-[16px]" style={{ lineHeight: 1.6 }}>
            {en ? 'Small changes from one day to the next say little. What matters is whether the seven-day average is clearly above or below 100, and whether it has been rising or falling.'
              : 'Los cambios pequeños de un día a otro dicen poco. Importa si el promedio de siete días está claramente por encima o por debajo de 100, y si viene subiendo o bajando.'}
          </p>
        </section>

        <section id="metodo" className="mb-10 max-w-3xl">
          <h2 className="mb-2" style={H2}>{en ? 'How it is calculated' : 'Cómo se calcula'}</h2>
          <p className="text-[16px] mb-3" style={{ lineHeight: 1.6 }}>
            {en ? `Every day Qhawarina gathers the news of up to ${data.metadata.outlets} Peruvian outlets, ${num(en, data.metadata.news)} items since March 2026. An artificial intelligence model (Claude) reads each one and gives it two scores from 0 to 100, one for political risk and one for economic risk, always with the same written criteria. An item with no risk gets 0. The index of the day is the average score of all the items, divided by the average from March to November 2026 and multiplied by 100.`
              : `Cada día Qhawarina reúne las noticias de hasta ${data.metadata.outlets} medios peruanos, ${num(en, data.metadata.news)} desde marzo de 2026. Un modelo de inteligencia artificial (Claude) lee cada una y le pone dos notas de 0 a 100, una de riesgo político y otra de riesgo económico, siempre con los mismos criterios escritos. Una noticia sin riesgo recibe 0. El índice del día es el promedio de las notas de todas las noticias, dividido entre el promedio de marzo a noviembre de 2026 y multiplicado por 100.`}
          </p>
          <p className="text-[16px] mb-3" style={{ lineHeight: 1.6 }}>
            {en ? 'Common crime does not count as political risk. Extortion and attacks on transport count only as economic risk, unless they lead to a state of emergency or a strike. Days on which too few of the usual outlets could be collected are left out, and the line joins the days with data. Since December 18, 2026 a newer version of the model reads the news. It gives higher scores, so they are adjusted with a set of news items read by both versions.'
              : 'La delincuencia común no cuenta como riesgo político. La extorsión y los ataques al transporte cuentan solo como riesgo económico, salvo que lleven a un estado de emergencia o a un paro. Los días en que faltaron demasiados de los medios habituales quedan fuera, y la línea une los días con datos. Desde el 18 de diciembre de 2026 lee las noticias una versión más nueva del modelo. Como pone notas más altas, se ajustan con un conjunto de noticias leídas por las dos versiones.'}
          </p>
          <p className="text-[16px]" style={{ lineHeight: 1.6 }}>
            {en ? 'These are experimental indicators. The model can miss an important item or give a few points to one that carries no risk, and this weighs more on the political index, where most items have low scores. That is why the page speaks of high or low readings and not of exact differences.'
              : 'Son indicadores experimentales. El modelo puede pasar por alto una noticia importante o dar unos puntos a una que no tiene riesgo, y eso pesa más en el índice político, donde la mayoría de las notas son bajas. Por eso conviene hablar de valores altos o bajos y no de diferencias exactas.'}
          </p>
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: Qhawarina, with news from Peruvian media. ' : 'Fuente: Qhawarina, con noticias de medios peruanos. '}
          <a href="/assets/data/risk.json" download className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
