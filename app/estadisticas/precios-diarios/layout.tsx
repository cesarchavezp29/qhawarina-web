import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Supermarket prices / Precios en supermercados | Qhawarina',
  description: 'Daily index of shelf prices at Peruvian supermarkets (Plaza Vea, Metro, Wong), by category. / Índice diario de precios de góndola en supermercados peruanos, por categoría.',
  openGraph: {
    images: [{ url: '/og-default.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-default.png'],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
