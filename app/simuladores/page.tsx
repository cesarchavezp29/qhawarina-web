import { getLocale } from 'next-intl/server';
import SimuladoresView from './SimuladoresView';

export default async function SimuladoresPage() {
  const en = (await getLocale()) === 'en';
  return <SimuladoresView en={en} />;
}
