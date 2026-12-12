import { getLocale } from 'next-intl/server';
// Built every night by scripts/export_web_data.py in the data repository from the BCRP daily series.
import data from '../../../public/assets/data/fx_interventions.json';
import MercadosView from './MercadosView';

export default async function MercadosPage() {
  const en = (await getLocale()) === 'en';
  return <MercadosView data={data as any} en={en} />;
}
