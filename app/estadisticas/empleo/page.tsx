import { getLocale } from 'next-intl/server';
// Built by scripts/build_lima_employment.py in the data repository from BCRP series (INEI survey); bundled at build time.
import data from '../../../public/assets/data/lima_employment.json';
import EmpleoView from './EmpleoView';

export default async function EmpleoPage() {
  const en = (await getLocale()) === 'en';
  return <EmpleoView data={data as any} en={en} />;
}
