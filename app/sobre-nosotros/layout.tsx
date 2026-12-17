import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Sobre Qhawarina',
  description: 'Qué es Qhawarina, de dónde salen sus cifras y cómo escribirle.',
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
