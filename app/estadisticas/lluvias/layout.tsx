import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Lluvias por departamentos | Qhawarina",
  description: "Lluvias de cada departamento del Perú frente a su promedio histórico, mes a mes. / Rainfall by department in Peru against its normal.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
