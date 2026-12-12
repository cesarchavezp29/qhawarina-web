import { getLocale } from 'next-intl/server';
// Built by scripts/build_department_poverty.py in the data repository: poverty measured in ENAHO by department and year.
import data from '../../../../public/assets/data/poverty_departments.json';
import MapasView from './MapasView';

export default async function PobrezaRegionalPage() {
  const en = (await getLocale()) === 'en';
  return <MapasView data={data as any} en={en} />;
}
