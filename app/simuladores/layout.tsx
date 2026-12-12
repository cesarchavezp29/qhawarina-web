import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Explora escenarios: crecimiento y pobreza, tasa de interés, dólar y precios | Qhawarina',
  description: 'Qué ha solido acompañar a qué en la economía peruana: crecimiento y pobreza, tasa de interés y crecimiento, dólar e inflación. Patrones de años pasados, no pronósticos. / What has tended to go with what in Peru\'s economy.',
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
