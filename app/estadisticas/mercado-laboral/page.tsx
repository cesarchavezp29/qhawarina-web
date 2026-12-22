import { getLocale } from 'next-intl/server';
// Built by scripts/build_isml_web.py in the data repository from the latest weekly vintage of the frozen model
// (H2-v1.0); bundled at build time.
import data from '../../../public/assets/data/isml.json';
import note from '../../../public/assets/data/isml_note.json';
import IsmlView from './IsmlView';

export default async function MercadoLaboralPage() {
  const en = (await getLocale()) === 'en';
  return <IsmlView data={data as any} figures={(note as any).figures} en={en} />;
}
