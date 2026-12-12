import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Explora tu departamento: pobreza, ingresos, empleo, salud y dengue | Qhawarina',
  description: 'El perfil de cada departamento del Perú en un mapa interactivo: pobreza, ingresos, informalidad, educación, agua, anemia y dengue. / A profile of every department of Peru.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
