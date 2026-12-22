import { getLocale } from 'next-intl/server';
// Built by scripts/build_risk_web.py in the data repository; bundled at build time.
import data from '../../../public/assets/data/risk.json';
import RiskPage from '../../components/risk/RiskPage';

export default async function Page() {
  const en = (await getLocale()) === 'en';
  return <RiskPage index="irp" data={data as any} en={en} />;
}
