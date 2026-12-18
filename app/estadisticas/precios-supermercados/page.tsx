import { getLocale } from 'next-intl/server';
// Built by scripts/export_usual_price_web.py in the data repository (frozen code, commit 7d696a5); bundled at build time.
import data from '../../../public/assets/data/usual_price_index.json';
import SupermercadosView from './SupermercadosView';

export default async function PreciosSupermercadosPage() {
  const en = (await getLocale()) === 'en';
  return <SupermercadosView data={data as any} en={en} />;
}
