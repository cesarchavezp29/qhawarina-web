import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
// Built every day by scripts/export_policy_rule_web.py in the data repository.
import data from '../../../public/assets/data/policy_rule.json';
import BcrpGame from './BcrpGame';

export const metadata: Metadata = {
  title: 'Simulador: tú diriges el BCRP | Qhawarina',
  description: 'Vuelve a un momento real, fija la tasa de interés y mira qué hizo el BCRP. Después cambia las condiciones de hoy y mira adónde iría la tasa.',
};

export default async function PoliticaMonetariaPage() {
  return <BcrpGame data={data as any} en={(await getLocale()) === 'en'} />;
}
