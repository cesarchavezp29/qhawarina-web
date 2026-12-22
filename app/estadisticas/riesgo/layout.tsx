import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Riesgo político y económico en las noticias | Qhawarina',
  description: 'Cuánto riesgo político y económico describen cada día las noticias del Perú. El promedio de marzo a noviembre de 2026 es 100. / Political and economic risk in Peruvian news, day by day.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
