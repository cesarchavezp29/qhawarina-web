import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Gasto de los hogares | Qhawarina",
  description: "En qué gastan su dinero las familias peruanas, año a año. / What Peruvian households spend on.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
