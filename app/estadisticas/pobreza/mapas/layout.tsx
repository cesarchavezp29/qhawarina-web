import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Pobreza por departamento en el Perú, 2004 a hoy | Qhawarina",
  description: "La pobreza monetaria medida por la ENAHO en cada departamento del Perú, año por año. / Poverty measured by department in Peru, year by year.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
