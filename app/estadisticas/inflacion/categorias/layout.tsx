import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Inflación por rubros | Qhawarina",
  description: "Inflación de Lima Metropolitana por las doce divisiones de consumo del INEI, con sus grupos y clases. / Lima inflation by INEI consumption division.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
