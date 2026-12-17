import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
// Built every day by scripts/export_policy_rule_web.py in the data repository.
import data from '../../../public/assets/data/policy_rule.json';
// From the monetary transmission study, rebuilt by scripts/export_irf_web.py when it is re-estimated.
import irf from '../../../public/assets/data/policy_irf.json';
import BcrpGame from './BcrpGame';

export const metadata: Metadata = {
  title: 'Simulador: tú diriges el BCRP | Qhawarina',
  description: 'Vuelve a un momento real, fija la tasa de interés y mira qué hizo el BCRP. Después cambia las condiciones de hoy y mira adónde iría la tasa, y qué solió pasar con la economía, los precios y el dólar después de una sorpresa.',
};

export default async function PoliticaMonetariaPage() {
  return <BcrpGame data={data as any} irf={irf as any} en={(await getLocale()) === 'en'} />;
}
