import { getLocale } from 'next-intl/server';
// Built by scripts/build_society.py in the data repository from the ENAHO tables of the Observatorio; bundled at build time.
import data from '../../../public/assets/data/peru_households.json';
import HogaresView from './HogaresView';

export default async function HogaresPage() {
  const en = (await getLocale()) === 'en';
  return <HogaresView data={data as any} en={en} />;
}
