import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
// Rebuilt every night by scripts/build_repellent_note.py in the data repository.
import data from '../../../public/assets/data/repellent_note.json';
// The text of the note is frozen as published; only the charts move with the nightly file.
import edition from '../../../public/assets/data/repellent_note_edition.json';
import RepelentesView from './RepelentesView';

export const metadata: Metadata = {
  title: 'El dengue sube y los repelentes se agotan en las tiendas en línea | Qhawarina',
  description: 'Cuántos repelentes tienen en stock cada día las tiendas en línea de Plaza Vea, Metro y Wong, y cuánto cuestan, frente a los casos de dengue en el Perú.',
};

export default async function RepelentesPage() {
  return <RepelentesView live={data as any} d={edition as any} en={(await getLocale()) === 'en'} />;
}
