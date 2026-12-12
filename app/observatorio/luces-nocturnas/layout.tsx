import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Luces nocturnas: cómo se ilumina el Perú de noche | Qhawarina',
  description: 'La luz nocturna de cada departamento del Perú vista por satélite, mes a mes desde 2012: dónde hay más luz, dónde aumentó y dónde bajó, y para qué sirve este dato. / Night lights over Peru by department.',
};

export default function LucesNocturnasLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
