import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "La economía peruana, sector por sector | Qhawarina",
  description: "Cuánto crece cada sector de la economía peruana, trimestre a trimestre, con cifras oficiales del INEI. / Peru's growth by sector.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
