import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Pobreza por distrito en el Perú | Qhawarina",
  description: "Estimación de la pobreza en los distritos del Perú: el mapa distrital del INEI puesto al día con la ENAHO más reciente. / Poverty estimates for Peru's districts.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
