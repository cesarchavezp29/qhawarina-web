import type { Metadata } from 'next';
import PBISectionNav from './components/SectionNav';

export const metadata: Metadata = {
  title: 'Crecimiento de la economía peruana: cifra oficial y estimación del trimestre | Qhawarina',
  description: 'Cuánto crece la economía peruana: la cifra oficial del INEI, la estimación de Qhawarina para el trimestre en curso, por sector y por departamento. / Peru economic growth, official and estimated.',
  openGraph: {
    images: [{ url: '/og-pbi.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-pbi.png'],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <PBISectionNav />
    </>
  );
}
