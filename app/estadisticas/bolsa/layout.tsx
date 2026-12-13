import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Bolsa de Lima | Qhawarina",
  description: "Evolución del índice de la Bolsa de Valores de Lima. / The Lima stock exchange index.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
