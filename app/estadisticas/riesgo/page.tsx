import { getLocale } from 'next-intl/server';
// Built by scripts/build_risk_web.py in the data repository; bundled at build time.
import data from '../../../public/assets/data/risk.json';
import RiskView from './RiskView';

export default async function RiesgoPage() {
  const en = (await getLocale()) === 'en';
  return <RiskView data={data as any} en={en} />;
}
