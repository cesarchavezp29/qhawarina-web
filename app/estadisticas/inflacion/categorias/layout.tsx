import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Qué precios están subiendo en Lima | Qhawarina",
  description: "Inflación de Lima por grupo: alimentos, el resto de la canasta y la tendencia de fondo, con cifras oficiales. / Lima inflation by group.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
