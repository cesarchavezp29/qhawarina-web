import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "La economía de cada departamento del Perú | Qhawarina",
  description: "Crecimiento, electricidad, crédito y recaudación por departamento, con cifras oficiales del INEI y el Banco Central. / Official activity indicators by department.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
