import { ART, RULES } from './foodIcons';

const compiled = RULES.map(([pattern, art]) => [new RegExp(pattern), art] as const);
const cache = new Map<string, number>();

/* Drawing of a food next to its name. Decorative (the name says it), and nothing is drawn when no drawing fits. */
export default function FoodIcon({ name, size = 28, className = '' }: { name: string; size?: number; className?: string }) {
  let k = cache.get(name);
  if (k === undefined) {
    const n = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    k = compiled.find(([re]) => re.test(n))?.[1] ?? -1;
    cache.set(name, k);
  }
  if (k < 0) return null;
  return <svg viewBox="0 0 32 32" width={size} height={size} className={`flex-shrink-0 ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ART[k] }} />;
}
