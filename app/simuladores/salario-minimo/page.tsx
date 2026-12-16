import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
// Built by scripts/build_minimum_wage.py in the data repository.
import data from '../../../public/assets/data/minimum_wage.json';
import SimuladorSalario from './SimuladorSalario';

export const metadata: Metadata = {
  title: 'Simulador: tú decides el salario mínimo | Qhawarina',
  description: 'Elige un nuevo salario mínimo y mira cuántos asalariados ganan entre el mínimo de hoy y el tuyo, dónde trabajan y cómo se compara con los aumentos anteriores.',
};

export default async function SimuladorSalarioPage() {
  const en = (await getLocale()) === 'en';
  return <SimuladorSalario data={data as any} en={en} />;
}
