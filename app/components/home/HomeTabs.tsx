'use client';

/* The home page by theme: each tab fills the whole page with its own stories, figures and charts.
   The chosen theme goes into the address (?tema=), so a reload or a shared link opens the same page. */
import { ReactNode, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const INK = '#2D3142', RULE = '#E4DFD6';

export interface HomeTab { key: string; label: string; panel: ReactNode }

export default function HomeTabs(props: { tabs: HomeTab[]; start: string; en: boolean }) {
  // the address is read on the client: until then the page shows today's lead theme
  return <Suspense fallback={<Tabs {...props} chosen={props.start} />}><FromAddress {...props} /></Suspense>;
}

function FromAddress(props: { tabs: HomeTab[]; start: string; en: boolean }) {
  const k = useSearchParams().get('tema');
  return <Tabs {...props} chosen={k && props.tabs.some(t => t.key === k) ? k : props.start} />;
}

function Tabs({ tabs, en, chosen }: { tabs: HomeTab[]; start: string; en: boolean; chosen: string }) {
  const router = useRouter();
  const key = chosen;
  // the chosen region travels with the theme, so a shared link opens the same page for the same region
  const choose = (k: string) => {
    const r = typeof window !== 'undefined' ? localStorage.getItem('qh_region') : null;
    router.push(`/?tema=${k}${r ? `&region=${encodeURIComponent(r)}` : ''}`, { scroll: true });
  };
  const tab = tabs.find(t => t.key === key) ?? tabs[0];
  return (
    <>
      <nav className="sticky top-14 z-40 font-sans" style={{ background: 'rgba(250,248,244,0.96)', backdropFilter: 'blur(6px)', borderBottom: `1px solid ${RULE}` }} aria-label={en ? 'Themes' : 'Temas'}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex gap-2 overflow-x-auto whitespace-nowrap" role="tablist">
          {tabs.map(t => (
            <button key={t.key} role="tab" aria-selected={t.key === tab.key} onClick={() => choose(t.key)}
              className="shrink-0 text-[15px] font-semibold px-4 py-2 rounded-full transition-colors"
              style={{ background: t.key === tab.key ? INK : 'white', color: t.key === tab.key ? 'white' : INK, border: `1px solid ${t.key === tab.key ? INK : RULE}` }}>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
      <div key={tab.key} role="tabpanel" style={{ animation: 'qh-fade .35s ease' }}>
        <style>{`@keyframes qh-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`}</style>
        {tab.panel}
      </div>
      <p className="sr-only" aria-live="polite">{tab.label}</p>
    </>
  );
}
