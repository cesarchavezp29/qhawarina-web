import { ReactNode } from 'react';

interface ChartCardProps {
  children: ReactNode;
  className?: string;
  /** Extra padding override — defaults to p-6 */
  padding?: string;
}

/**
 * Standard chart container used across all Qhawarina stat pages.
 * Inherit the surrounding section background.
 */
export default function ChartCard({ children, className = '', padding = 'py-5' }: ChartCardProps) {
  return (
    <div
      className={`min-w-0 ${padding} mb-6 ${className}`}
      style={{ background: 'transparent' }}
    >
      {children}
    </div>
  );
}
