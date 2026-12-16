import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Simuladores: salario mínimo y política monetaria | Qhawarina',
  description: 'Tú decides el salario mínimo o la tasa de interés del BCRP y los datos responden.',
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
