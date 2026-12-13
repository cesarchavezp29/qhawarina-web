import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Tasas de interés | Qhawarina",
  description: "Tasa de referencia del BCRP, tasa interbancaria y rendimiento de los bonos del Estado. / Central Bank rate and government bond yields.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
