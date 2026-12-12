import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Pobreza en el Perú, trimestre a trimestre, desde 2004 | Qhawarina",
  description: "La pobreza monetaria medida en la ENAHO por trimestre de entrevista, de 2004 al último año publicado. / Poverty in Peru measured quarter by quarter since 2004.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
