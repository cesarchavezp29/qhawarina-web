import { getLocale } from 'next-intl/server';
import data from '../../../../public/assets/data/peru_households.json';
import HogaresView from '../HogaresView';

export default async function Page() {
  const en = (await getLocale()) === 'en';
  return <HogaresView data={data as any} en={en} view="desigualdad" />;
}
