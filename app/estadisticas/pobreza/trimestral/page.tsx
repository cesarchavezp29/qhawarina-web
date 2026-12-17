import { getLocale } from 'next-intl/server';
// Built by scripts/nowcast_poverty_quarterly.py in the data repository: poverty measured in ENAHO by quarter of interview,
// and Qhawarina's estimate for the quarters the survey has not published yet. Bundled at build time.
import data from '../../../../public/assets/data/poverty_quarterly.json';
// Monthly line: smoothed survey series up to the last annual file, then scripts/nowcast_poverty_monthly.py.
import monthly from '../../../../public/assets/data/poverty_monthly.json';
import TrimestralView from './TrimestralView';

export default async function PobrezaTrimestralPage() {
  const en = (await getLocale()) === 'en';
  return <TrimestralView data={data as any} monthly={monthly as any} en={en} />;
}
