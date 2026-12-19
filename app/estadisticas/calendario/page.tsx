'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';

/* The calendar is computed from today's date with the usual publication rule of each institution, so it never runs out.
   Rules: INEI consumer prices on day 1; INEI national production and Lima employment on day 15; BCRP policy rate on the
   second Thursday; BCRP Inflation Report on the third Friday of March, June, September and December; INEI quarterly GDP
   in the second half of February, May, August and November; INEI poverty in the first half of May.
   "approx" marks the releases whose day is not fixed by a rule. */
type Who = 'INEI' | 'BCRP';
interface Item { date: Date; who: Who; es: string; en: string; whyEs: string; whyEn: string; href: string; approx?: boolean }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B', TEAL = '#1F776C';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const COLOR: Record<Who, string> = { INEI: INK, BCRP: TEAL };

const nthWeekday = (y: number, m: number, weekday: number, n: number) => {
  const first = new Date(y, m, 1).getDay();
  return new Date(y, m, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
};
const back = (y: number, m: number, k: number) => { const d = new Date(y, m - k, 1); return { y: d.getFullYear(), m: d.getMonth() }; };

function build(from: Date, months: number): Item[] {
  const out: Item[] = [];
  for (let k = 0; k <= months; k++) {
    const d0 = new Date(from.getFullYear(), from.getMonth() + k, 1);
    const y = d0.getFullYear(), m = d0.getMonth();
    const p1 = back(y, m, 1), p2 = back(y, m, 2);
    out.push({ date: new Date(y, m, 1), who: 'INEI', es: `Inflación de ${MES[p1.m]}`, en: `Inflation for ${MON[p1.m]}`,
      whyEs: 'Cuánto subieron los precios en Lima y en el país durante el mes anterior.', whyEn: 'How much prices rose in Lima and in the country during the previous month.', href: '/estadisticas/inflacion' });
    out.push({ date: nthWeekday(y, m, 4, 2), who: 'BCRP', es: 'Tasa de interés de referencia', en: 'Policy interest rate',
      whyEs: 'El Banco Central decide si sube, baja o mantiene su tasa. Mueve el costo de los créditos y el dólar.', whyEn: 'The Central Bank decides whether to raise, cut or hold its rate. It moves the cost of credit and the dollar.', href: '/estadisticas/intervenciones' });
    out.push({ date: new Date(y, m, 15), who: 'INEI', es: `Producción nacional de ${MES[p2.m]}`, en: `National production for ${MON[p2.m]}`,
      whyEs: 'Cuánto creció la economía ese mes, sector por sector.', whyEn: 'How much the economy grew that month, sector by sector.', href: '/estadisticas/pbi' });
    out.push({ date: new Date(y, m, 15), who: 'INEI', es: `Empleo en Lima hasta ${MES[p1.m]}`, en: `Employment in Lima up to ${MON[p1.m]}`,
      whyEs: 'Desempleo, empleo adecuado e ingresos en Lima Metropolitana, en los últimos tres meses.', whyEn: 'Unemployment, adequate employment and earnings in Metropolitan Lima over the last three months.', href: '/estadisticas/empleo' });
    if ([2, 5, 8, 11].includes(m)) out.push({ date: nthWeekday(y, m, 5, 3), who: 'BCRP', es: 'Reporte de Inflación', en: 'Inflation Report',
      whyEs: 'Las proyecciones del Banco Central para el crecimiento, la inflación y el dólar.', whyEn: 'The Central Bank’s projections for growth, inflation and the dollar.', href: '/estadisticas/pbi' });
    if ([1, 4, 7, 10].includes(m)) { const q = back(y, m, 2); const n = Math.floor(q.m / 3) + 1;
      out.push({ date: new Date(y, m, 22), who: 'INEI', approx: true, es: `PBI del trimestre ${n} de ${q.y}`, en: `GDP for quarter ${n} of ${q.y}`,
        whyEs: 'La cifra oficial de crecimiento del trimestre. Con ella se compara la estimación de Qhawarina.', whyEn: 'The official growth figure for the quarter. Qhawarina’s estimate is compared with it.', href: '/estadisticas/pbi' }); }
    if (m === 4) out.push({ date: new Date(y, m, 9), who: 'INEI', approx: true, es: `Pobreza de ${y - 1}`, en: `Poverty in ${y - 1}`,
      whyEs: 'Cuántas personas fueron pobres el año anterior, en el país y en cada departamento.', whyEn: 'How many people were poor the year before, in the country and in each department.', href: '/estadisticas/pobreza' });
  }
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return out.filter(i => i.date >= start).sort((a, b) => a.date.getTime() - b.date.getTime());
}

export default function CalendarioPage() {
  const en = useLocale() === 'en';
  const [today, setToday] = useState<Date | null>(null);
  const [who, setWho] = useState<Who | 'all'>('all');
  useEffect(() => { setToday(new Date()); }, []);          // the reader's date, not the date of the last build
  const items = useMemo(() => (today ? build(today, 3) : []), [today]);
  const list = items.filter(i => who === 'all' || i.who === who);
  const next = list[0];
  const days = (d: Date) => today ? Math.round((d.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000) : 0;
  const inDays = (n: number) => n === 0 ? (en ? 'today' : 'hoy') : n === 1 ? (en ? 'tomorrow' : 'mañana') : en ? `in ${n} days` : `en ${n} días`;
  const groups = useMemo(() => {
    const g: { key: string; title: string; rows: Item[] }[] = [];
    list.forEach(i => {
      const key = `${i.date.getFullYear()}-${i.date.getMonth()}`;
      const title = `${(en ? MON : MES)[i.date.getMonth()]} ${i.date.getFullYear()}`;
      if (!g.length || g[g.length - 1].key !== key) g.push({ key, title, rows: [] });
      g[g.length - 1].rows.push(i);
    });
    return g;
  }, [list, en]);
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Calendar' : 'Calendario'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {next
            ? (en ? `Next: ${next.en.charAt(0).toLowerCase() + next.en.slice(1)}, ${inDays(days(next.date))}` : `Lo próximo: ${next.es.charAt(0).toLowerCase() + next.es.slice(1)}, ${inDays(days(next.date))}`)
            : (en ? 'What comes out and when' : 'Qué dato sale y cuándo')}
        </h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? 'The official figures of the next three months, and what each one tells.' : 'Las cifras oficiales de los próximos tres meses, y qué cuenta cada una.'}
        </p>

        <div className="pt-4 pb-5 mb-9" style={{ borderTop: `3px solid ${TERRA}`, borderBottom: `1px solid ${RULE}` }}>
          <p className="text-[15px] font-bold mb-1" style={{ color: TERRA }}>{en ? 'On Qhawarina, without waiting' : 'En Qhawarina, sin esperar'}</p>
          <p className="text-[16px]" style={{ lineHeight: 1.55 }}>
            {en ? 'Every night: ' : 'Cada noche: '}
            <Link href="/estadisticas/precios-diarios" className="underline underline-offset-4" style={{ color: LINK }}>{en ? 'supermarket prices' : 'precios de supermercados'}</Link>{', '}
            <Link href="/estadisticas/precios-diarios/mayoristas" className="underline underline-offset-4" style={{ color: LINK }}>{en ? 'wholesale markets' : 'mercados mayoristas'}</Link>{', '}
            <Link href="/estadisticas/inflacion/tiempo-real" className="underline underline-offset-4" style={{ color: LINK }}>{en ? 'the inflation estimate' : 'la estimación de inflación'}</Link>{', '}
            <Link href="/estadisticas/intervenciones" className="underline underline-offset-4" style={{ color: LINK }}>{en ? 'the dollar' : 'el dólar'}</Link>{en ? ' and ' : ' y '}
            <Link href="/estadisticas/el-nino" className="underline underline-offset-4" style={{ color: LINK }}>{en ? 'sea temperature' : 'la temperatura del mar'}</Link>
            {en ? '. Every week: ' : '. Cada semana: '}
            <Link href="/estadisticas/dengue" className="underline underline-offset-4" style={{ color: LINK }}>dengue</Link>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label={en ? 'Institution' : 'Institución'}>
          <button onClick={() => setWho('all')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(who === 'all')}>{en ? 'All' : 'Todo'}</button>
          <button onClick={() => setWho('INEI')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(who === 'INEI')}>INEI</button>
          <button onClick={() => setWho('BCRP')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(who === 'BCRP')}>{en ? 'Central Bank' : 'Banco Central'}</button>
        </div>

        {groups.map(g => (
          <section key={g.key} className="mb-9">
            <h2 className="mb-2 capitalize" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{g.title}</h2>
            {g.rows.map((i, k) => {
              const n = days(i.date);
              return (
                <div key={`${g.key}-${k}`} className="grid grid-cols-[64px,1fr] gap-4 py-3.5" style={{ borderTop: `1px solid ${RULE}` }}>
                  <div className="text-center">
                    <p style={{ fontFamily: SERIF, fontSize: '2rem', lineHeight: 1, color: n <= 7 ? TERRA : INK }}>{i.approx ? '~' : ''}{i.date.getDate()}</p>
                    <p className="text-[12px] mt-1" style={{ color: SOFT }}>{(en ? DAY : DIA)[i.date.getDay()].slice(0, 3)}</p>
                  </div>
                  <div>
                    <p className="text-[17px] font-bold">
                      {en ? i.en : i.es}
                      <span className="ml-2 text-[12px] font-bold px-2 py-0.5 rounded-full align-middle" style={{ color: 'white', background: COLOR[i.who] }}>{i.who}</span>
                      {n <= 14 && <span className="ml-2 text-[13px] font-normal" style={{ color: TERRA }}>{inDays(n)}</span>}
                    </p>
                    <p className="text-[15px] mt-0.5" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>
                      {en ? i.whyEn : i.whyEs}{i.approx ? (en ? ' The day is approximate.' : ' El día es aproximado.') : ''}{' '}
                      <Link href={i.href} className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'See it on Qhawarina' : 'Verlo en Qhawarina'}</Link>
                    </p>
                  </div>
                </div>
              );
            })}
          </section>
        ))}

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en
            ? 'Dates follow the usual rule of each institution: INEI publishes prices on day 1 and production and employment on day 15, and the Central Bank sets its rate on the second Thursday of the month. A holiday can move them. The official calendars: '
            : 'Las fechas siguen la regla habitual de cada institución: el INEI publica precios el día 1 y producción y empleo el día 15, y el Banco Central fija su tasa el segundo jueves del mes. Un feriado puede moverlas. Los calendarios oficiales: '}
          <a href="https://www.gob.pe/inei" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>INEI</a>{' · '}
          <a href="https://www.bcrp.gob.pe/" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>BCRP</a>
        </p>
      </div>
    </div>
  );
}
