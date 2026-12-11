import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Todos los precios de supermercado, producto por producto | Qhawarina',
  description: 'Precio de góndola diario de más de 30 mil productos en Plaza Vea, Metro y Wong, con su historia y variación. / Daily shelf price of more than 30 thousand products at Peruvian supermarkets.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
