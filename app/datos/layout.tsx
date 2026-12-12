import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Datos: descarga las cifras detrás de cada gráfico | Qhawarina',
  description: 'Descarga gratis las cifras de Qhawarina sobre la economía peruana en CSV y JSON: inflación, PBI, dólar, precios, pobreza, empleo, salario mínimo y luces nocturnas. Sin registro.',
  openGraph: {
    images: [{ url: '/og-datos.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-datos.png'],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
