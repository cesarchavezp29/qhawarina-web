import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'El salario mínimo en el Perú: qué pasó cuando subió y cuánto ganan los trabajadores | Qhawarina',
  description: 'El salario mínimo vigente, cómo cambiaron los salarios después de los aumentos de 2016, 2018, 2022 y 2025, y cuántos trabajadores ganan menos de cada monto. / Peru\'s minimum wage: what happened after each rise and what workers earn.',
};

export default function SalarioMinimoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
