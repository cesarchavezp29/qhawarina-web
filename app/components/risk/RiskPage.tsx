'use client';

import Link from 'next/link';
import RiskChart, { type Mark } from './RiskChart';
import { num } from '../../lib/fmt';

type Key = 'irp' | 'ire';
type Reading = { date: string; irp: number; ire: number };
interface Data {
  metadata: { news: number; outlets: number };
  latest: Reading; week_before: Reading;
  dates: string[]; irp: number[]; ire: number[]; irp_7d: (number | null)[]; ire_7d: (number | null)[];
}
const INK = '#2D3142', SOFT = '#5F605B', BODY = '#3A3D4A', TERRA = '#C65D3E', TEAL = '#2A9D8F', RULE = '#E4DED5';
const SERIF = 'var(--font-serif, Georgia, serif)';
const H2 = { fontFamily: SERIF, fontSize: '1.6rem' };
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const MEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (iso: string, en: boolean, year = true) => {
  const [y, m, d] = iso.split('-').map(Number);
  return en ? `${MEN[m - 1]} ${d}${year ? `, ${y}` : ''}` : `${d} de ${MES[m - 1]}${year ? ` de ${y}` : ''}`;
};

/* The days that stand out, checked one by one against the news of the day. Written by hand: nothing here is generated. */
const MARKS: Record<Key, Mark[]> = {
  irp: [
    { d: '2026-03-17', es: 'Renuncia la premier Miralles', en: 'Prime minister Miralles resigns',
      textEs: 'Denisse Miralles dejó la Presidencia del Consejo de Ministros un día antes de pedir el voto de confianza al Congreso. Luis Arroyo asumió el cargo.',
      textEn: 'Denisse Miralles left office one day before asking Congress for a vote of confidence. Luis Arroyo took over as prime minister.' },
    { d: '2026-04-12', es: 'Fallas en la jornada electoral', en: 'Failures on election day',
      textEs: 'Muchas mesas de votación no abrieron a tiempo por falta de material electoral. La votación se amplió hasta las 6 p. m. y la ONPE informó que más de 63 mil electores de Lima no pudieron votar.',
      textEn: 'Many polling stations did not open on time because voting material was missing. Voting was extended to 6 p.m. and the electoral office (ONPE) said that more than 63,000 voters in Lima could not vote.' },
    { d: '2026-04-22', es: 'Salen dos ministros por los F-16', en: 'Two ministers leave over the F-16s',
      textEs: 'El presidente José María Balcázar postergó la compra de los aviones F-16. El canciller Hugo de Zela renunció y el ministro de Defensa, Carlos Díaz, dejó el cargo. Es el valor más alto del índice.',
      textEn: 'President José María Balcázar postponed the purchase of F-16 aircraft. Foreign minister Hugo de Zela resigned and defence minister Carlos Díaz left office. This is the highest reading of the index.' },
    { d: '2026-05-27', es: 'Paro agrario', en: 'Farmers’ strike',
      textEs: 'Los productores de arroz cumplieron su tercer día de paro, con carreteras bloqueadas. La ONPE advirtió que el paro ponía en riesgo el traslado del material para la segunda vuelta.',
      textEn: 'Rice farmers were on the third day of a strike, with roads blocked. ONPE warned that the strike put at risk the delivery of voting material for the runoff.' },
    { d: '2026-06-23', es: 'Sánchez no reconocerá un gobierno de Fujimori', en: 'Sánchez will not recognise a Fujimori government',
      textEs: 'Roberto Sánchez, candidato en la segunda vuelta, anunció que no reconocería un eventual gobierno de Keiko Fujimori.',
      textEn: 'Roberto Sánchez, a candidate in the runoff, announced that he would not recognise a government led by Keiko Fujimori.' },
    { d: '2026-09-20', es: 'Asesinato de la candidata Susy Aponte', en: 'Murder of candidate Susy Aponte',
      textEs: 'Fue asesinada la periodista Susy Aponte, candidata al gobierno regional de Áncash.',
      textEn: 'Susy Aponte, a journalist and candidate for regional governor of Áncash, was murdered.' },
    { d: '2026-09-30', es: 'Moción contra el ministro del Interior', en: 'Motion against the interior minister',
      textEs: 'Los diputados discutían una moción de censura contra el ministro del Interior, César Astudillo. Al día siguiente se informó que no fue censurado.',
      textEn: 'Deputies were debating a motion to censure interior minister César Astudillo. The next day it was reported that he had not been censured.' },
    { d: '2026-12-10', es: 'Moción contra el canciller y paro minero', en: 'Motion against the foreign minister, mining strike',
      textEs: 'La Cámara de Diputados postergó el debate de la censura contra el canciller Carlos Espá, que rechazó al día siguiente. Los mineros informales mantenían bloqueos contra la Ley MAPE.',
      textEn: 'The Chamber of Deputies postponed the debate on censuring foreign minister Carlos Espá, and rejected the motion the next day. Informal miners kept roads blocked in protest against the small-scale mining law.' },
  ],
  ire: [
    { d: '2026-03-09', es: 'Crisis del gas de Camisea', en: 'Camisea gas crisis',
      textEs: 'La rotura del ducto de Camisea, a inicios de marzo, dejó al país con una pequeña parte del gas natural que consume. Subió el precio del balón de gas y los grifos advirtieron desabastecimiento. Es el valor más alto del índice.',
      textEn: 'The break of the Camisea pipeline in early March left the country with a small part of the natural gas it uses. Bottled gas became more expensive and petrol stations warned of shortages. This is the highest reading of the index.' },
    { d: '2026-05-26', es: 'Paro agrario', en: 'Farmers’ strike',
      textEs: 'Los productores de arroz bloquearon carreteras y se suspendieron salidas de buses al norte y al sur. Los transportistas anunciaron otro paro para el 2 de junio.',
      textEn: 'Rice farmers blocked roads, and buses to the north and south were suspended. Transport companies announced another strike for June 2.' },
    { d: '2026-07-19', es: 'Sismo en Junín y alerta por El Niño', en: 'Junín earthquake, El Niño warning',
      textEs: 'Un sismo de magnitud 5,1, ocurrido la noche anterior, dejó seis muertos y viviendas destruidas en Junín. En esos días también se advirtió que El Niño costero podía ser extraordinario a fines de año.',
      textEn: 'A magnitude 5.1 earthquake the night before left six dead and homes destroyed in Junín. Those days also brought the warning that the coastal El Niño could become extraordinary by the end of the year.' },
    { d: '2026-08-17', es: 'Inundaciones en Lima Sur y huaicos', en: 'Floods in southern Lima, landslides',
      textEs: 'Las lluvias inundaron calles y viviendas en Villa El Salvador y otros distritos del sur de Lima. Los huaicos cortaron la Panamericana Sur en Arequipa y cerró el aeropuerto de Tacna.',
      textEn: 'Rain flooded streets and homes in Villa El Salvador and other districts of southern Lima. Landslides cut the southern Pan-American highway in Arequipa, and Tacna airport closed.' },
    { d: '2026-11-02', es: 'Tumbes se inunda y la inflación pasa de 5%', en: 'Tumbes floods and inflation passes 5%',
      textEs: 'Las lluvias inundaron Tumbes y obligaron a evacuar a familias. Un día antes se conoció que los precios subieron 5,25% en un año, muy por encima del máximo de 3% que busca el Banco Central.',
      textEn: 'Rain flooded Tumbes and families had to be evacuated. The day before, new figures showed that prices had risen 5.25% in a year, well above the 3% ceiling of the Central Bank’s target.' },
    { d: '2026-11-27', es: 'Inundaciones en Piura y Tumbes', en: 'Floods in Piura and Tumbes',
      textEs: 'Doce horas de lluvia inundaron Piura, donde el agua superó el metro de altura en algunas zonas. También se inundó Tumbes.',
      textEn: 'Twelve hours of rain flooded Piura, where the water rose above one metre in some areas. Tumbes was flooded too.' },
    { d: '2026-12-04', es: 'Piura se inunda otra vez', en: 'Piura floods again',
      textEs: 'Las lluvias volvieron a inundar calles y viviendas de Piura y se desbordó el río Chipillico. También hubo inundaciones en Tumbes y Lambayeque.',
      textEn: 'Rain flooded streets and homes in Piura again and the Chipillico river overflowed. Tumbes and Lambayeque were flooded too.' },
    { d: '2026-12-11', es: 'Bloqueos mineros y El Niño', en: 'Mining blockades and El Niño',
      textEs: 'El paro de los mineros informales mantenía carreteras bloqueadas en cuatro regiones. El mismo día, el Banco Central advirtió que la inflación, de 6,3% anual, tardaría más en bajar por El Niño.',
      textEn: 'The strike by informal miners kept roads blocked in four regions. The same day the Central Bank warned that inflation, at 6.3% a year, would take longer to come down because of El Niño.' },
  ],
};

const COPY = {
  irp: {
    color: TERRA, file: 'riesgo-politico', other: { href: '/estadisticas/riesgo-economico', es: 'Ver el índice de riesgo económico', en: 'See the economic risk index' },
    title: { es: 'Riesgo político en las noticias', en: 'Political risk in the news' },
    code: { es: 'Índice de riesgo político (IRP)', en: 'Political risk index (IRP)' },
    lead: { es: 'Cuánto riesgo político describen cada día las noticias del Perú. 100 es el promedio de marzo a noviembre de 2026 y 200 es el doble.',
      en: 'How much political risk Peruvian news describes each day. 100 is the average from March to November 2026 and 200 is twice as much.' },
    counts: {
      es: ['El índice sube con las noticias sobre choques entre el Gobierno y el Congreso, mociones de censura, renuncias o caídas de ministros, paros y protestas contra las autoridades, elecciones cuestionadas y violencia contra autoridades o candidatos. Pesan más los hechos consumados que las amenazas: la renuncia de un ministro suma más que el anuncio de una moción.',
        'No sube con los nombramientos, las leyes de rutina, las encuestas ni la agenda de campaña. Tampoco con la delincuencia común, salvo que alcance al Estado, por ejemplo con un estado de emergencia o la salida de un ministro. Lo que pasa en otros países solo cuenta si involucra al Estado peruano.'],
      en: ['The index rises with news about clashes between the government and Congress, censure motions, ministers who resign or are removed, strikes and protests against the authorities, disputed elections, and violence against officials or candidates. Things that have happened weigh more than threats: a minister’s resignation adds more than the announcement of a motion.',
        'It does not rise with appointments, routine laws, polls or campaign schedules. Nor does it rise with common crime, unless it reaches the state, for example with a state of emergency or the departure of a minister. Events abroad count only if they involve the Peruvian state.'],
    },
    caution: { es: 'En política la mayoría de las noticias recibe notas bajas, así que unos puntos de más o de menos pesan más en este índice que en el económico.',
      en: 'In politics most items get low scores, so a few points more or less weigh more on this index than on the economic one.' },
  },
  ire: {
    color: TEAL, file: 'riesgo-economico', other: { href: '/estadisticas/riesgo-politico', es: 'Ver el índice de riesgo político', en: 'See the political risk index' },
    title: { es: 'Riesgo económico en las noticias', en: 'Economic risk in the news' },
    code: { es: 'Índice de riesgo económico (IRE)', en: 'Economic risk index (IRE)' },
    lead: { es: 'Cuánto riesgo para la economía describen cada día las noticias del Perú. 100 es el promedio de marzo a noviembre de 2026 y 200 es el doble.',
      en: 'How much risk to the economy Peruvian news describes each day. 100 is the average from March to November 2026 and 200 is twice as much.' },
    counts: {
      es: ['El índice sube con las noticias sobre daños o amenazas a la actividad económica: inundaciones y otros desastres que frenan la producción o cortan carreteras, paros y bloqueos, falta de gas o combustible, alzas fuertes de precios y problemas graves en las cuentas del Estado o de empresas públicas. Las olas de extorsión que paralizan el transporte o el comercio también cuentan.',
        'No sube con las cifras de rutina, los buenos resultados, el precio de un solo producto ni los pronósticos del clima. Lo que ocurre en otros países cuenta solo cuando la noticia muestra un efecto en el Perú, por ejemplo en el precio de los combustibles o en las exportaciones.'],
      en: ['The index rises with news about damage or threats to economic activity: floods and other disasters that halt production or cut roads, strikes and blockades, shortages of gas or fuel, sharp price rises, and serious trouble in the accounts of the state or of public companies. Waves of extortion that bring transport or trade to a halt also count.',
        'It does not rise with routine figures, good results, the price of a single product or weather forecasts. Events abroad count only when the news shows an effect on Peru, for example on fuel prices or exports.'],
    },
    caution: { es: 'Un solo desastre puede ocupar decenas de noticias el mismo día, así que el índice refleja también cuánta atención le dan los medios.',
      en: 'A single disaster can fill dozens of items on the same day, so the index also reflects how much attention the media give it.' },
  },
};

const level = (v: number, en: boolean) =>
  v >= 150 ? (en ? 'well above its average' : 'muy por encima de su promedio')
    : v >= 110 ? (en ? 'above its average' : 'por encima de su promedio')
    : v > 90 ? (en ? 'close to its average' : 'cerca de su promedio')
    : (en ? 'below its average' : 'por debajo de su promedio');

/* Average of the days of each month; the month of the last day may still be running. */
function Months({ rows, color, en }: { rows: { d: string; v: number }[]; color: string; en: boolean }) {
  const name = (m: string) => (en ? MEN : MES)[Number(m.slice(5)) - 1];
  const keys = rows.map(r => r.d.slice(0, 7)).filter((m, i, a) => a.indexOf(m) === i);
  const all = keys.map(m => { const v = rows.filter(r => r.d.startsWith(m)).map(r => r.v); return { m, v: v.reduce((a, b) => a + b, 0) / v.length }; });
  const last = rows[rows.length - 1].d, [y, mo, d] = last.split('-').map(Number);
  const running = d < new Date(Date.UTC(y, mo, 0)).getUTCDate() ? all[all.length - 1] : null;
  const done = all.filter(a => a !== running), top = Math.max(...all.map(a => a.v));
  const hi = done.reduce((a, b) => (b.v > a.v ? b : a)), lo = done.reduce((a, b) => (b.v < a.v ? b : a));
  const n = (v: number) => num(en, Math.round(v)), H = 190;
  return (
    <section className="mb-12">
      <h2 className="mb-1" style={H2}>{en ? 'Month by month' : 'Mes a mes'}</h2>
      <p className="text-[16px] mb-6" style={{ lineHeight: 1.6, maxWidth: 1200 }}>
        {en ? `The highest month was ${name(hi.m)}, with an average of ${n(hi.v)}, and the lowest was ${name(lo.m)}, with ${n(lo.v)}.` : `El mes más alto fue ${name(hi.m)}, con un promedio de ${n(hi.v)}, y el más bajo fue ${name(lo.m)}, con ${n(lo.v)}.`}
        {running && (en ? ` So far in ${name(running.m)}, up to the ${d}th, the average is ${n(running.v)}.`.replace(/(\d)th,/, (_, q) => q + (d % 100 > 10 && d % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] ?? 'th') + ',')
          : ` En lo que va de ${name(running.m)}, hasta el día ${d}, el promedio es ${n(running.v)}.`)}
      </p>
      <div className="relative max-w-[1200px]" role="img" aria-label={all.map(a => `${name(a.m)} ${n(a.v)}`).join(', ')}>
        <div className="flex items-end gap-1.5 sm:gap-4" style={{ height: H + 24, borderBottom: `1px solid ${INK}` }}>
          {all.map(a => (
            <div key={a.m} className="flex-1 text-center">
              <span className="text-[14px] sm:text-[15px] font-bold tabular-nums">{n(a.v)}</span>
              <div style={{ height: (a.v / top) * H, background: color, opacity: a === running ? 0.55 : 1, borderRadius: '3px 3px 0 0' }} />
            </div>
          ))}
        </div>
        <div className="flex gap-1.5 sm:gap-4 mt-1.5">
          {all.map(a => <span key={a.m} className="flex-1 text-center text-[13px]" style={{ color: SOFT }}>{name(a.m).slice(0, 3)}</span>)}
        </div>
      </div>
      <p className="text-[14px] mt-3" style={{ color: SOFT, maxWidth: 1200 }}>{en ? 'Average of the days of each month. March to November 2026 = 100.' : 'Promedio de los días de cada mes. Marzo a noviembre de 2026 = 100.'}{running && (en ? ' The lighter bar is the month still running.' : ' La barra más clara es el mes que todavía no termina.')}</p>
    </section>
  );
}

/* One page for each index (irp, political; ire, economic). */
export default function RiskPage({ index: k, data, en }: { index: Key; data: Data; en: boolean }) {
  const C = COPY[k], l = en ? 'en' : 'es', now = data.latest[k], a = Math.round(data.week_before[k]), b = Math.round(now);
  const rows = data.dates.map((d, i) => ({ d, v: data[k][i], m: data[`${k}_7d`][i] }));
  const events = MARKS[k].map((m, i) => ({ ...m, n: i + 1, v: rows.find(r => r.d === m.d)?.v })).filter(m => m.v != null);
  const move = Math.abs(b - a) < 10 ? (en ? `A week earlier it was at ${num(en, a)}, almost the same.` : `Una semana antes estaba en ${num(en, a)}, casi igual.`)
    : (en ? `It ${b > a ? 'rose' : 'fell'} from ${num(en, a)} a week earlier.` : `${b > a ? 'Subió' : 'Bajó'} desde ${num(en, a)}, donde estaba una semana antes.`);
  const P = 'text-[16px] mb-3', LH = { lineHeight: 1.6, maxWidth: 'none' };
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'News · Peru · Experimental' : 'Noticias · Perú · Experimental'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{C.title[l]}</h1>
        <p className="text-[17px] mb-6 max-w-2xl" style={{ color: BODY, lineHeight: 1.5 }}>{C.lead[l]}</p>
        <div className="flex flex-wrap items-baseline gap-x-4">
          <span style={{ fontFamily: SERIF, fontSize: 'clamp(4rem, 10vw, 6rem)', lineHeight: 1.05, color: C.color }}>{num(en, b)}</span>
          <span className="text-[18px]" style={{ color: BODY }}>{level(now, en)}</span>
        </div>
        <p className="text-[16px] mb-10" style={{ color: BODY }}>{move} <span style={{ color: SOFT }}>{en ? `Average of the seven days to ${day(data.latest.date, en)}.` : `Promedio de los siete días hasta el ${day(data.latest.date, en)}.`}</span></p>

        <section className="mb-12">
          <h2 className="mb-3" style={H2}>{C.code[l]}</h2>
          <RiskChart id={C.file} title={C.code[l]} rows={rows} marks={MARKS[k]} color={C.color} en={en} />
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={H2}>{en ? 'What happened on the highest days' : 'Qué pasó en los días más altos'}</h2>
          <p className="text-[15px] mb-5" style={{ color: SOFT }}>{en ? 'The large figure is the index on that day.' : 'La cifra grande es el índice de ese día.'}</p>
          <div className="grid md:grid-cols-2 gap-x-14 max-w-[1200px]">
            {events.map(m => (
              <article key={m.d} className="flex gap-5 py-5" style={{ borderTop: `1px solid ${RULE}` }}>
                <span className="w-16 shrink-0 text-right tabular-nums" style={{ fontFamily: SERIF, fontSize: '2rem', lineHeight: 1.1, color: C.color }}>{num(en, Math.round(m.v!))}</span>
                <div>
                  <p className="text-[14px]" style={{ color: SOFT }}><b className="min-[1048px]:hidden" style={{ color: INK }}>{m.n} · </b>{day(m.d, en)}</p>
                  <h3 className="text-[17px] font-bold mb-1">{en ? m.en : m.es}</h3>
                  <p className="text-[15px]" style={{ color: BODY, lineHeight: 1.55 }}>{en ? m.textEn : m.textEs}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <Months rows={rows} color={C.color} en={en} />

        <div className="grid md:grid-cols-2 gap-x-14 max-w-[1200px]">
        <section className="mb-10">
          <h2 className="mb-2" style={H2}>{en ? 'Which news counts' : 'Qué noticias cuentan'}</h2>
          {C.counts[l].map(t => <p key={t} className={P} style={LH}>{t}</p>)}
        </section>

        <section className="mb-10">
          <h2 className="mb-2" style={H2}>{en ? 'How to read it' : 'Cómo leerlo'}</h2>
          <p className={P} style={LH}>
            {en ? 'The index measures what the news reports, not the probability that something will happen. A reading of 200 means that the news describes twice as much risk as on average, not that a crisis is twice as likely. Small changes from one day to the next say little. What matters is whether the seven-day average is clearly above or below 100, and whether it has been rising or falling.'
              : 'El índice mide lo que cuentan las noticias, no la probabilidad de que algo ocurra. Un valor de 200 significa que las noticias describen el doble de riesgo que en promedio, no que una crisis sea el doble de probable. Los cambios pequeños de un día a otro dicen poco. Importa si el promedio de siete días está claramente por encima o por debajo de 100, y si viene subiendo o bajando.'}
          </p>
          <p className={P} style={LH}>
            {en ? 'The political and the economic index are each compared with their own average, so one cannot be compared with the other. If one is at 150 and the other at 75, that does not mean that the first risk is twice as large. '
              : 'El índice político y el económico se comparan cada uno con su propio promedio, así que no se comparan entre sí. Si uno está en 150 y el otro en 75, no quiere decir que el primer riesgo sea el doble. '}
            <Link href={C.other.href} className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{C.other[l]}</Link>
          </p>
        </section>

        </div>

        <section id="metodo" className="mb-10 max-w-[1200px]">
          <h2 className="mb-2" style={H2}>{en ? 'How it is calculated' : 'Cómo se calcula'}</h2>
          <div className="md:columns-2 gap-14 [&>p]:break-inside-avoid">
          <p className={P} style={LH}>
            {en ? `Every day Qhawarina gathers the news of up to ${data.metadata.outlets} Peruvian outlets, ${num(en, data.metadata.news)} items since March 2026. An artificial intelligence model (Claude) reads each one and gives it a score from 0 to 100 for this risk, always with the same written criteria. An item with no risk gets 0. The index of the day is the average score of all the items, divided by the average from March to November 2026 and multiplied by 100.`
              : `Cada día Qhawarina reúne las noticias de hasta ${data.metadata.outlets} medios peruanos, ${num(en, data.metadata.news)} desde marzo de 2026. Un modelo de inteligencia artificial (Claude) lee cada una y le pone una nota de 0 a 100 por este riesgo, siempre con los mismos criterios escritos. Una noticia sin riesgo recibe 0. El índice del día es el promedio de las notas de todas las noticias, dividido entre el promedio de marzo a noviembre de 2026 y multiplicado por 100.`}
          </p>
          <p className={P} style={LH}>
            {en ? 'Days on which too few of the usual outlets could be collected are left out, and the line joins the days with data. Since December 18, 2026 a newer version of the model reads the news. It gives higher scores, so they are adjusted with a set of news items read by both versions.'
              : 'Los días en que faltaron demasiados de los medios habituales quedan fuera, y la línea une los días con datos. Desde el 18 de diciembre de 2026 lee las noticias una versión más nueva del modelo. Como pone notas más altas, se ajustan con un conjunto de noticias leídas por las dos versiones.'}
          </p>
          <p className={P} style={LH}>
            {en ? 'This is an experimental indicator. The model can miss an important item or give a few points to one that carries no risk. ' : 'Es un indicador experimental. El modelo puede pasar por alto una noticia importante o dar unos puntos a una que no tiene riesgo. '}{C.caution[l]}
          </p>
          </div>
          <a href="/assets/papers/risk_indices_peru.pdf" target="_blank" rel="noopener" className="inline-block mt-1 text-[16px] font-semibold underline underline-offset-4" style={{ color: '#A9432B' }}>
            {en ? 'Read the paper with the method and the results (PDF)' : 'Leer el paper con el método y los resultados (PDF, en inglés)'}
          </a>
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: Qhawarina, with news from Peruvian media.' : 'Fuente: Qhawarina, con noticias de medios peruanos.'}
        </p>
      </div>
    </div>
  );
}
