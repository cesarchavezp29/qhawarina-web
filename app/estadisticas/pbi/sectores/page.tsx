import { getLocale } from 'next-intl/server';
// Built every night by scripts/export_gdp_sectoral.py in the data repository: official quarterly growth by sector (INEI, via BCRP).
import data from '../../../../public/assets/data/gdp_sectoral.json';
import SectoresView from './SectoresView';

export default async function PBISectoresPage() {
  const en = (await getLocale()) === 'en';
  return <SectoresView data={data as any} en={en} />;
}
