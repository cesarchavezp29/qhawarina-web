import { getLocale } from 'next-intl/server';
import data from '../../../../public/assets/data/gdp_nowcast.json';
import EvolucionView, { Serie } from '../../components/EvolucionView';
import { num } from '../../../lib/fmt';

export default async function PBIEvolucionPage() {
  const en = (await getLocale()) === 'en';
  const d = data as any;
  const off = (d.quarterly_series as { quarter: string; official: number | null }[]).filter(r => r.official != null) as { quarter: string; official: number }[];
  const target: string = d.nowcast.target_period, value: number = d.nowcast.value;
  const hasEst = !off.some(r => r.quarter === target);
  const points = [...off.map(r => ({ d: r.quarter, v: r.official })), ...(hasEst ? [{ d: target, v: value }] : [])];
  const last = off[off.length - 1];
  const q = (s: string, e: boolean) => e ? `quarter ${s.slice(-1)} of ${s.slice(0, 4)}` : `trimestre ${s.slice(-1)} de ${s.slice(0, 4)}`;
  const series: Serie[] = [{ key: 'q', es: 'Por trimestre', en: 'By quarter', points, estimateFrom: hasEst ? target : undefined, citeEs: 'Crecimiento de la economía peruana frente al mismo trimestre del año anterior', citeEn: 'Growth of the Peruvian economy against the same quarter a year before',
    noteEs: 'Cuánto creció la producción del país frente al mismo trimestre un año antes. La línea oscura es la cifra oficial del INEI. El tramo en rojo es la estimación de Qhawarina para el trimestre en curso. La caída de 2020 es la pandemia.',
    noteEn: 'How much the country’s output grew against the same quarter a year before. The dark line is INEI’s official figure. The red stretch is Qhawarina’s estimate for the current quarter. The 2020 fall is the pandemic.' }];
  return <EvolucionView en={en} back={{ href: '/estadisticas/pbi', es: 'PBI', en: 'GDP' }} kickerEs="El crecimiento desde 2004" kickerEn="Growth since 2004"
    titleEs={`La economía creció ${num(false, last.official, 2)}% en el ${q(last.quarter, false)}`} titleEn={`The economy grew ${num(true, last.official, 2)}% in the ${q(last.quarter, true)}`}
    leadEs={hasEst ? `Para el ${q(target, false)}, que aún no tiene cifra oficial, Qhawarina estima ${num(false, value, 2)}%.` : 'Cifra oficial del INEI.'}
    leadEn={hasEst ? `For the ${q(target, true)}, which has no official figure yet, Qhawarina estimates ${num(true, value, 2)}%.` : 'Official INEI figure.'}
    series={series} dec={1} spans={[[20, '5 años', '5 years'], [40, '10 años', '10 years'], [0, 'Desde 2004', 'Since 2004']]}
    citeSrc={{ es: 'INEI, vía BCRP', en: 'INEI via BCRP', estEs: 'Qhawarina, con datos del INEI y el BCRP', estEn: 'Qhawarina, with INEI and BCRP data' }}
    sourceEs="Fuente: INEI, producto bruto interno trimestral, vía Banco Central. Estimación del trimestre en curso: Qhawarina." sourceEn="Source: INEI, quarterly gross domestic product, through the Central Bank. Current-quarter estimate: Qhawarina." download="/assets/data/gdp_nowcast.json" />;
}
