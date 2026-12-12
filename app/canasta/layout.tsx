import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Tu canasta: cuánto cambió el costo de lo que compras | Qhawarina',
  description: 'Arma tu canasta de alimentos y mira cuánto cuesta hoy, cuánto costaba hace una semana, un mes o un año, y qué producto explica el cambio. Precios mayoristas de Lima, actualizados cada día. / Build your food basket and see how its cost changed.',
  openGraph: { images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
