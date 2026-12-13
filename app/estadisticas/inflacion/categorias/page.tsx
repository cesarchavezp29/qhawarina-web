import { getLocale } from 'next-intl/server';
// Built every night by scripts/export_inflation_divisions.py in the data repository, from INEI's monthly price reports.
import data from '../../../../public/assets/data/inflation_divisions.json';
import DivisionesView from './DivisionesView';

export default async function InflacionCategoriasPage() {
  const en = (await getLocale()) === 'en';
  return <DivisionesView data={data as any} en={en} />;
}
