import { getLocale } from 'next-intl/server';
// Built by scripts/update_ntl_if_due.py in the data repository (NASA Black Marble, monthly since 2012).
import data from '../../../public/assets/data/ntl_departments.json';
import LucesView from './LucesView';

export default async function LucesNocturnasPage() {
  const en = (await getLocale()) === 'en';
  return <LucesView data={data as any} en={en} />;
}
