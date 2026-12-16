import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Indicador Semanal del Mercado Laboral (ISML) | Qhawarina',
  description: 'Una lectura semanal de las condiciones del mercado laboral peruano, construida a partir de estadísticas oficiales del BCRP y el INEI. Promedio 2023–2025 = 100. / Weekly labour-market indicator for Peru.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
