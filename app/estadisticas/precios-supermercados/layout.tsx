import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Precios en supermercados en línea | Qhawarina',
  description: 'Cuánto cambian los precios de los productos envasados en Plaza Vea, Metro y Wong, día a día, comparados con el IPC del INEI. / Online supermarket prices in Lima, day by day.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
