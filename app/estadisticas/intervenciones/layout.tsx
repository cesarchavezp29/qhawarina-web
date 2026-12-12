import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Dólar, Banco Central, tasas y Bolsa de Lima | Qhawarina',
  description: 'El dólar día a día, las compras y ventas de dólares del Banco Central, la tasa de referencia, los bonos del Estado y la Bolsa de Lima. / The dollar, Central Bank purchases, rates, bonds and the Lima exchange.',
  openGraph: {
    images: [{ url: '/og-mercado-cambiario.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-mercado-cambiario.png'],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
