import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Inflación por ciudades | Qhawarina",
  description: "Cuánto subieron los precios en cada ciudad del Perú, según el INEI, mes a mes. / Official inflation in 26 Peruvian cities, month by month.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
