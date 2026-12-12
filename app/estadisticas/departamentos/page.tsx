import { getLocale } from 'next-intl/server';
// Built by scripts/build_society.py (ENAHO, ENDES) and scripts/build_home_edition.py (dengue) in the data repository.
import data from '../../../public/assets/data/peru_departments.json';
import edition from '../../../public/assets/data/home_edition.json';
import DepartamentosView from './DepartamentosView';

export default async function DepartamentosPage() {
  const en = (await getLocale()) === 'en';
  const e = edition as any;
  return <DepartamentosView data={data as any} dengue={e.dengue_map.departments} dengueWeeks={[e.dengue_map.week_from, e.dengue_map.week_to]} en={en} />;
}
