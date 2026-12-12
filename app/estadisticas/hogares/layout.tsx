import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Ingresos, pobreza y gasto de los hogares peruanos desde 2004 | Qhawarina',
  description: 'Cuánto ganan los peruanos, cuántos entran y salen de la pobreza cada año, cómo cambió la desigualdad y en qué gastan los hogares, con los microdatos de la ENAHO. / Income, poverty and household spending in Peru.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
