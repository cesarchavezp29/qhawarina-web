import { getLocale } from 'next-intl/server';
// Built by scripts/build_department_activity.py in the data repository: official series only (INEI and BCRP).
import data from '../../../../public/assets/data/department_activity.json';
import ActividadView from './ActividadView';

export default async function ActividadDepartamentosPage() {
  const en = (await getLocale()) === 'en';
  return <ActividadView data={data as any} en={en} />;
}
