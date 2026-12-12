import type { Metadata } from 'next';
import PobrezaSectionNav from './components/SectionNav';

export const metadata: Metadata = {
  title: 'Pobreza en el Perú: cifras oficiales y estimación del año | Qhawarina',
  description: 'La pobreza en el Perú desde 2004, por departamento y por distrito, con la cifra oficial del INEI y la estimación de Qhawarina para el año en curso. / Poverty in Peru since 2004.',
  openGraph: {
    images: [{ url: '/og-pobreza.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-pobreza.png'],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <PobrezaSectionNav />
    </>
  );
}
