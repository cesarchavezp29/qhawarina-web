import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Desigualdad de ingresos | Qhawarina",
  description: "Cómo se distribuyen los ingresos en el Perú: brecha entre percentiles y coeficiente de Gini. / Income inequality in Peru.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
