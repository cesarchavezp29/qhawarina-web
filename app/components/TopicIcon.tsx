import { PAGE_TOPIC, TOPIC_ART } from './topicIcons';

/* Qhawarina's drawing of a topic (El Niño, dengue, the dollar...), by page or by name. Decorative: the label says it. */
export default function TopicIcon({ href, topic, size = 24, className = '' }: { href?: string; topic?: string; size?: number; className?: string }) {
  const art = TOPIC_ART[topic ?? PAGE_TOPIC[href ?? ''] ?? ''];
  if (!art) return null;
  return <svg viewBox="0 0 32 32" width={size} height={size} className={`flex-shrink-0 ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />;
}
