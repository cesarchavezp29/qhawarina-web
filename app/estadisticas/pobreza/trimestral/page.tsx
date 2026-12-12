import { getLocale } from 'next-intl/server';
// Built by scripts/nowcast_poverty_quarterly.py in the data repository: poverty measured in ENAHO by quarter of interview,
// and Qhawarina's estimate for the quarters the survey has not published yet. Bundled at build time.
import data from '../../../../public/assets/data/poverty_quarterly.json';
import TrimestralView from './TrimestralView';

export default async function PobrezaTrimestralPage() {
  const en = (await getLocale()) === 'en';
  // The 2026 estimates in the file are not shown. The model forecasts each quarter's year-on-year change on its own,
  // so its path jumps from 25.7% (measured, 2025-T4) to 27.4% (2026-T1): impossible for an average of four quarters
  // unless one quarter were about seven points worse than a year before. Shown again once the model is fixed.
  const shown = { ...(data as any), nowcast: [] };
  return <TrimestralView data={shown} en={en} />;
}
