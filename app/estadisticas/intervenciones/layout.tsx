import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Dólar y tipo de cambio | Qhawarina',
  description: 'El precio del dólar día a día y las compras y ventas de dólares del Banco Central. / The dollar and Central Bank purchases.',
  openGraph: {
    images: [{ url: '/og-mercado-cambiario.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-mercado-cambiario.png'],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
