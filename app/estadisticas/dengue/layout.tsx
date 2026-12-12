import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Dengue en el Perú, semana a semana: mapa por departamento | Qhawarina',
  description: 'Casos de dengue por departamento y por semana epidemiológica, con datos del CDC-MINSA actualizados cada semana. / Weekly dengue cases in Peru by department.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
