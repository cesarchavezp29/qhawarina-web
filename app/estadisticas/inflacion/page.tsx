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
  const cards = [
    { href: '/estadisticas/inflacion/graficos', es: 'Serie histórica', en: 'Long series', dEs: 'Inflación de Lima desde 2004, mensual y anual.', dEn: 'Lima inflation since 2004, monthly and yearly.' },
    { href: '/estadisticas/inflacion/categorias', es: 'Inflación por rubros', en: 'Inflation by category', dEs: 'Las doce divisiones de consumo.', dEn: 'The twelve consumption divisions.' },
    { href: '/estadisticas/inflacion/mapas', es: 'Inflación por ciudades', en: 'Inflation by city', dEs: 'Compara la inflación entre ciudades.', dEn: 'Compare inflation across cities.' },
    { href: '/estadisticas/inflacion/tiempo-real', es: 'Inflación de este mes', en: "This month's inflation", dEs: 'Estimación diaria de Qhawarina.', dEn: "Qhawarina's daily estimate." },
  ];

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Prices and inflation' : 'Precios e inflación'}</p>
        <h1 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Official inflation' : 'Inflación oficial'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-1" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? 'Change in consumer prices published by INEI.' : 'Variación de precios al consumidor publicada por el INEI.'}
        </p>
        <p className="text-[13px] tracking-[0.1em] uppercase mb-8" style={{ color: SOFT }}>
          {en ? `Metropolitan Lima · ${mName(last.month, true)} ${last.month.slice(0, 4)}` : `Lima Metropolitana · ${mName(last.month, false)} de ${last.month.slice(0, 4)}`}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-4 max-w-2xl">
          <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1 }}>{n(last.official)}%</p>
            <p className="text-[15px] mt-2">{en ? `Inflation in ${mName(last.month, true)}` : `Inflación de ${mName(last.month, false)}`}</p>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Official figure · INEI' : 'Cifra oficial · INEI'}</p>
          </div>
          <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
            <p style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1 }}>{n(yearly, 1)}%</p>
            <p className="text-[15px] mt-2">{en ? `Twelve months to ${mName(last.month, true)}` : `Doce meses hasta ${mName(last.month, false)}`}</p>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Official figure · INEI' : 'Cifra oficial · INEI'}</p>
          </div>
        </div>
        {pending && (
          <p className="text-[15px] mb-10">
            {en ? `Qhawarina's estimate for ${mName(target, true)}: ` : `Estimación de Qhawarina para ${mName(target, false)}: `}
            <span className="font-bold" style={{ color: TERRA }}>{n(est)}%</span>{' · '}
            <Link href="/estadisticas/inflacion/tiempo-real" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? "This month's inflation" : 'Inflación de este mes'}</Link>
          </p>
        )}

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? `Official and estimated, ${rows[0].label} to ${rows[rows.length - 1].label}` : `Cifra oficial y estimación, ${rows[0].label} a ${rows[rows.length - 1].label}`}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {en
              ? 'For past months the estimate is a reconstruction with the current method, not what was published then.'
              : 'Para los meses pasados, la estimación es una reconstrucción con el método actual, no lo publicado entonces.'}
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
          <Link href="/metodologia#inflacion" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Sources and methods' : 'Fuentes y metodología'}</Link>{' · '}
          <a href="/assets/data/inflacion_mensual.csv" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
