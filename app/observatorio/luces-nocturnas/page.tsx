import { getLocale } from 'next-intl/server';
// Built by scripts/update_ntl_if_due.py in the data repository (NASA Black Marble, monthly since 2012).
import data from '../../../public/assets/data/ntl_departments.json';
// Pictures for the viewer: scripts/build_ntl_web_images.py (2012 on) and build_ntl_web_history.py (1992 on).
import viewer from '../../../public/assets/data/ntl_viewer.json';
import history from '../../../public/assets/data/ntl_viewer_history.json';
import LucesView from './LucesView';

export default async function LucesNocturnasPage() {
  const en = (await getLocale()) === 'en';
  return <LucesView data={data as any} viewer={viewer as any} history={history.years} en={en} />;
}
