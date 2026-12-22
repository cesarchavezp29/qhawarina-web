import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Riesgo político en las noticias | Qhawarina',
  description: 'Cuánto riesgo político describen cada día las noticias del Perú: crisis de gabinete, mociones de censura, paros y elecciones cuestionadas. / Political risk in Peruvian news, day by day.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
