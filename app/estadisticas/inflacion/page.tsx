import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { num } from '../../lib/fmt';
import PairBars from '../components/PairBars';
// Built every night by scripts/export_web_data.py: official monthly inflation and Qhawarina's estimate of the current month.
import data from '../../../public/assets/data/inflation_nowcast.json';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'], SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default async function InflacionPage() {
  const en = (await getLocale()) === 'en';
  const d = data as any;
  const months = d.monthly_series as { month: string; official: number | null }[];
  const off = months.filter(m => m.official != null) as { month: string; official: number }[];
  const last = off[off.length - 1];
  const yearly = (off.slice(-12).reduce((a, x) => a * (1 + x.official / 100), 1) - 1) * 100;       // twelve months compounded
  const target: string = d.nowcast.target_period, est: number = d.nowcast.value;
  const pending = !off.some(m => m.month === target);
  const mName = (ym: string, e: boolean) => (e ? MON : MES)[Number(ym.slice(5)) - 1];
  const recent = (d.recent_months as { month: string; official: number | null; nowcast: number | null; model?: string }[]).filter(r => r.model !== 'earlier').slice(-12);
  const rows = recent.map(r => ({ label: `${(en ? SHORT_EN : SHORT_ES)[Number(r.month.slice(5)) - 1]} ${r.month.slice(2, 4)}`, official: r.official, estimate: r.nowcast, pending: r.official == null }));
  const n = (v: number, dec = 2) => num(en, v, dec);
  const up = (v: number, e: boolean) => v >= 0 ? (e ? 'rose' : 'subieron') : (e ? 'fell' : 'bajaron');
  const cards = [
    { href: '/estadisticas/inflacion/tiempo-real', es: 'Día a día', en: 'Day by day', dEs: 'Cómo cambia la estimación del mes cada día y qué productos la mueven.', dEn: 'How this month\u2019s estimate changes every day and which products move it.' },
    { href: '/estadisticas/inflacion/graficos', es: 'Evolución', en: 'Over time', dEs: 'La inflación de Lima desde 2004, mes a mes y frente a un año antes.', dEn: 'Lima inflation since 2004, month by month and against a year before.' },
    { href: '/estadisticas/inflacion/categorias', es: 'Qué sube', en: 'What is rising', dEs: 'Alimentos, el resto de la canasta y las medidas de tendencia.', dEn: 'Food, the rest of the basket and the trend measures.' },
    { href: '/estadisticas/inflacion/mapas', es: 'Ciudades', en: 'Cities', dEs: 'La inflación oficial en 26 ciudades del país.', dEn: 'Official inflation in 26 cities.' },
  ];

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Inflation in Lima' : 'Inflación en Lima'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {pending
            ? (en ? `Prices in Lima would rise ${n(est)}% in ${mName(target, true)}` : `Los precios en Lima subirían ${n(est)}% en ${mName(target, false)}`)
            : (en ? `Prices in Lima ${up(last.official, true)} ${n(Math.abs(last.official))}% in ${mName(last.month, true)}` : `Los precios en Lima ${up(last.official, false)} ${n(Math.abs(last.official))}% en ${mName(last.month, false)}`)}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? `In ${mName(last.month, true)} they ${up(last.official, true)} ${n(Math.abs(last.official))}%, according to INEI. Over twelve months: ${n(yearly, 1)}%.`
            : `En ${mName(last.month, false)} ${up(last.official, false)} ${n(Math.abs(last.official))}%, según el INEI. En doce meses: ${n(yearly, 1)}%.`}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          {pending && (
            <div className="pt-4" style={{ borderTop: `3px solid ${TERRA}` }}>
              <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1, color: TERRA }}>{n(est)}%</p>
              <p className="text-[15px] mt-2">{en ? `Qhawarina's estimate for ${mName(target, true)}, with prices up to today.` : `Estimación de Qhawarina para ${mName(target, false)}, con los precios hasta hoy.`}</p>
              <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Not official. INEI publishes its figure on day 1.' : 'No es oficial. El INEI publica su cifra el día 1.'}</p>
            </div>
          )}
          <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1 }}>{n(last.official)}%</p>
            <p className="text-[15px] mt-2">{en ? `Official figure for ${mName(last.month, true)} ${last.month.slice(0, 4)}.` : `Cifra oficial de ${mName(last.month, false)} de ${last.month.slice(0, 4)}.`}</p>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>INEI</p>
          </div>
          <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1 }}>{n(yearly, 1)}%</p>
            <p className="text-[15px] mt-2">{en ? `Rise in the twelve months to ${mName(last.month, true)}.` : `Alza en los doce meses hasta ${mName(last.month, false)}.`}</p>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>INEI</p>
          </div>
        </div>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'The last twelve months' : 'Los últimos doce meses'}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {en
              ? 'Price change in each month. For past months the estimate is what the current method would have said at the end of the month: a reconstruction, not a record of what was published then. For the month in course it is today\u2019s estimate, with the month still unfinished.'
              : 'Cambio de precios en cada mes. Para los meses pasados, la estimación es lo que el método actual habría dicho al cierre del mes: una reconstrucción, no un registro de lo publicado entonces. Para el mes en curso es la estimación de hoy, con el mes todavía sin terminar.'}
          </p>
          <PairBars rows={rows} en={en} dec={2} aria={en ? 'Official monthly inflation and Qhawarina estimate, last twelve months' : 'Inflación mensual oficial y estimación de Qhawarina, últimos doce meses'} />
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {cards.map(c => (
            <Link key={c.href} href={c.href} className="block pt-4" style={{ borderTop: `3px solid ${INK}` }}>
              <p className="text-[18px] font-bold underline underline-offset-4" style={{ color: LINK }}>{en ? c.en : c.es}</p>
              <p className="text-[15px] mt-1.5" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>{en ? c.dEn : c.dEs}</p>
            </Link>
          ))}
        </div>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI, consumer price index for Metropolitan Lima. Estimate: Qhawarina. ' : 'Fuente: INEI, índice de precios al consumidor de Lima Metropolitana. Estimación: Qhawarina. '}
          <Link href="/metodologia#inflacion" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'How it is made' : 'Cómo se hace'}</Link>{' · '}
          <a href="/assets/data/inflacion_mensual.csv" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
