import type { Metadata } from 'next';
import InflacionSectionNav from './components/SectionNav';

export const metadata: Metadata = {
  title: 'Inflación en Lima: la cifra oficial y la estimación del mes | Qhawarina',
  description: 'Cuánto suben los precios en Lima: la cifra oficial del INEI, la estimación de Qhawarina para el mes en curso, qué sube y la inflación en 26 ciudades. / Inflation in Lima, official and estimated.',
  openGraph: {
    images: [{ url: '/og-inflacion.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-inflacion.png'],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <InflacionSectionNav />
      {children}
    </>
  );
}
