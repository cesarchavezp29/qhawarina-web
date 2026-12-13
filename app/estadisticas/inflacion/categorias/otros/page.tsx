import { getLocale } from 'next-intl/server';
// The technical groupings (food, core, tradables...) from the BCRP series, kept under "Other inflation measures".
import data from '../../../../../public/assets/data/inflation_categories.json';
import CategoriasView from '../CategoriasView';

export default async function OtrosIndicadoresPage() {
  const en = (await getLocale()) === 'en';
  return <CategoriasView data={data as any} en={en} />;
}
