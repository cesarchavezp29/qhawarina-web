import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Expectativas económicas | Qhawarina",
  description: "Inflación, crecimiento y tipo de cambio que esperan analistas, empresas e inversionistas. / Expected inflation, growth and exchange rate.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
