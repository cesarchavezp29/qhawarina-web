import { getLocale } from 'next-intl/server';
import data from '../../../../public/assets/data/inflation_nowcast.json';
import EvolucionView, { Serie } from '../../components/EvolucionView';
import { num } from '../../../lib/fmt';

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default async function InflacionEvolucionPage() {
  const en = (await getLocale()) === 'en';
  const rows = (data as any).monthly_series as { month: string; official: number | null; nowcast: number | null }[];
  const off = rows.filter(r => r.official != null) as { month: string; official: number }[];
  const est = rows.filter(r => r.official == null && r.nowcast != null);
  // twelve monthly changes compounded: the official year-on-year rate
  const yearly = off.map((r, i) => i < 11 ? null : { d: r.month, v: (off.slice(i - 11, i + 1).reduce((a, x) => a * (1 + x.official / 100), 1) - 1) * 100 }).filter(Boolean) as { d: string; v: number }[];
  const monthly = [...off.map(r => ({ d: r.month, v: r.official })), ...est.map(r => ({ d: r.month, v: r.nowcast as number }))];
  const last = yearly[yearly.length - 1], peak = yearly.reduce((a, b) => (b.v > a.v ? b : a));
  const lab = (ym: string, e: boolean) => `${(e ? MON : MES)[Number(ym.slice(5)) - 1]}${e ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const series: Serie[] = [
    { key: 'year', es: 'Frente a un año antes', en: 'Against a year before', points: yearly, citeEs: 'Inflación en Lima Metropolitana, variación en doce meses', citeEn: 'Inflation in Metropolitan Lima, change over twelve months',
      noteEs: 'Cuánto más caro está todo frente al mismo mes del año anterior. Es la cifra que se suele llamar "la inflación". Cifras oficiales del INEI.', noteEn: 'How much dearer everything is than in the same month a year before. This is the figure usually called "inflation". Official INEI figures.' },
    { key: 'month', es: 'Mes a mes', en: 'Month by month', points: monthly, estimateFrom: est[0]?.month, citeEs: 'Inflación en Lima Metropolitana, variación mensual', citeEn: 'Inflation in Metropolitan Lima, change in the month',
      noteEs: 'Cuánto cambiaron los precios en cada mes. La línea oscura es oficial. El tramo en rojo es la estimación de Qhawarina para el mes que aún no tiene cifra del INEI.', noteEn: 'How much prices changed in each month. The dark line is official. The red stretch is Qhawarina’s estimate for the month with no INEI figure yet.' },
  ];
  return <EvolucionView en={en} back={{ href: '/estadisticas/inflacion', es: 'Inflación', en: 'Inflation' }} kickerEs="La inflación desde 2004" kickerEn="Inflation since 2004"
    titleEs={`La inflación de Lima está en ${num(false, last.v, 2)}%`} titleEn={`Lima inflation stands at ${num(true, last.v, 2)}%`}
    leadEs={`Dato de ${lab(last.d, false)}. El punto más alto desde 2005 fue ${num(false, peak.v, 2)}%, en ${lab(peak.d, false)}.`} leadEn={`Figure for ${lab(last.d, true)}. The highest point since 2005 was ${num(true, peak.v, 2)}%, in ${lab(peak.d, true)}.`}
    series={series} dec={2} spans={[[36, '3 años', '3 years'], [120, '10 años', '10 years'], [0, 'Desde 2004', 'Since 2004']]}
    citeSrc={{ es: 'INEI', en: 'INEI', estEs: 'Qhawarina, con precios diarios en línea', estEn: 'Qhawarina, from daily online prices' }}
    sourceEs="Fuente: INEI, índice de precios al consumidor de Lima Metropolitana, vía Banco Central." sourceEn="Source: INEI, consumer price index for Metropolitan Lima, through the Central Bank." download="/assets/data/inflation_nowcast.json" />;
}
