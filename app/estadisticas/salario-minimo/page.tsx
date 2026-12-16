import { getLocale } from 'next-intl/server';
// Built by scripts/build_minimum_wage.py in the data repository.
import data from '../../../public/assets/data/minimum_wage.json';
// Built by scripts/build_minimum_wage_epen.py: the same counts quarter by quarter, from the quarterly employment survey.
import epen from '../../../public/assets/data/minimum_wage_epen.json';
import SalarioMinimoView from './SalarioMinimoView';

export default async function SalarioMinimoPage() {
  const en = (await getLocale()) === 'en';
  return <SalarioMinimoView data={data as any} epen={epen as any} en={en} />;
}
