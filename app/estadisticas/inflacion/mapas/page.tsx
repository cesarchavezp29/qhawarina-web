import { getLocale } from 'next-intl/server';
// Built by scripts/parse_inei_city_prices.py in the data repository: official INEI price changes in 26 cities.
import data from '../../../../public/assets/data/inflation_cities.json';
import CiudadesView from './CiudadesView';

export default async function InflacionCiudadesPage() {
  const en = (await getLocale()) === 'en';
  return <CiudadesView data={data as any} en={en} />;
}
