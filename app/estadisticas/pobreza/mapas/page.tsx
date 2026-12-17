import { getLocale } from 'next-intl/server';
// Built by scripts/build_department_poverty.py in the data repository: poverty measured in ENAHO by department and year.
import data from '../../../../public/assets/data/poverty_departments.json';
// Level of each department in the current year, with a range checked on past years (scripts/build_department_nowcast.py).
import nowcast from '../../../../public/assets/data/poverty_department_nowcast.json';
import MapasView from './MapasView';

export default async function PobrezaRegionalPage() {
  const en = (await getLocale()) === 'en';
  return <MapasView data={data as any} next={nowcast as any} en={en} />;
}
