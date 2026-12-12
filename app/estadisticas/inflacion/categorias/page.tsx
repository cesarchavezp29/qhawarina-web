import { getLocale } from 'next-intl/server';
// Built every night by scripts/export_inflation_categories.py in the data repository from the BCRP series (INEI data).
import data from '../../../../public/assets/data/inflation_categories.json';
import CategoriasView from './CategoriasView';

export default async function InflacionCategoriasPage() {
  const en = (await getLocale()) === 'en';
  return <CategoriasView data={data as any} en={en} />;
}
