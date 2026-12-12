import { getLocale } from 'next-intl/server';
// Built by scripts/build_minimum_wage.py in the data repository.
import data from '../../../public/assets/data/minimum_wage.json';
import SalarioMinimoView from './SalarioMinimoView';

export default async function SalarioMinimoPage() {
  const en = (await getLocale()) === 'en';
  return <SalarioMinimoView data={data as any} en={en} />;
}
