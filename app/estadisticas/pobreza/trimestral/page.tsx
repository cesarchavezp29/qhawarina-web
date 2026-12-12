import { getLocale } from 'next-intl/server';
// Built by scripts/nowcast_poverty_quarterly.py in the data repository: poverty measured in ENAHO by quarter of interview,
// and Qhawarina's estimate for the quarters the survey has not published yet. Bundled at build time.
import data from '../../../../public/assets/data/poverty_quarterly.json';
import TrimestralView from './TrimestralView';

export default async function PobrezaTrimestralPage() {
  const en = (await getLocale()) === 'en';
  return <TrimestralView data={data as any} en={en} />;
}
