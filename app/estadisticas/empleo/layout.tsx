import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Empleo en Lima: desempleo, ingresos y subempleo, mes a mes | Qhawarina',
  description: 'Desempleo, personas con empleo, ingreso mensual y subempleo en Lima Metropolitana desde 2001, con las cifras oficiales del INEI actualizadas cada mes. / Lima labour market since 2001.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
