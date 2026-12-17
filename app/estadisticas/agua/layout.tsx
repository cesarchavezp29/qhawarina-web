import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Cuánto cuesta el agua en cada ciudad del Perú | Qhawarina",
  description: "Recibo de agua y desagüe de una casa en cada ciudad atendida por una empresa regulada por Sunass, y su evolución desde 2024. / Water bill by city in Peru.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
