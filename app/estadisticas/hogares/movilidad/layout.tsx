import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Entradas y salidas de la pobreza | Qhawarina",
  description: "Cuántas personas salen o caen en la pobreza cada año, según la ENAHO Panel. / Moving in and out of poverty in Peru.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
