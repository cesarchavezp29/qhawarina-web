import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Todos los precios mayoristas de Lima, producto por producto | Qhawarina',
  description: 'Precio diario en soles por kilo de cada producto del boletín mayorista del MIDAGRI en Lima: tubérculos, hortalizas, frutas, pollo y huevo. / Daily wholesale price of every product in the MIDAGRI bulletin for Lima.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
