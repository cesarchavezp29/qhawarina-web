import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Cuánto cuesta la luz en cada zona del Perú | Qhawarina",
  description: "Recibo de luz de una casa que consume 100 kWh al mes en cada sistema eléctrico del Perú, con la tarifa residencial de Osinergmin, y su evolución. / Electricity bill by area in Peru.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
