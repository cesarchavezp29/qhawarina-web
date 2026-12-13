import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Correcciones | Qhawarina',
  description: 'Registro de las cifras, gráficos y textos de Qhawarina que corregimos o retiramos: qué cambió, cuándo y dónde.',
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
