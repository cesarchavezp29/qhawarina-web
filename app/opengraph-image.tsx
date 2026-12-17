import { ImageResponse } from 'next/og';
import { TOPIC_ART } from './components/topicIcons';

export const runtime = 'edge';
export const alt = 'Qhawarina: la economía peruana, día a día';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const PAPER = '#FAF8F4', INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E8E4DF';
const ICONS = ['el_nino', 'crate', 'dollar', 'wage', 'pot', 'mosquito', 'growth'];
const svg = (k: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="96" height="96">${TOPIC_ART[k]}</svg>`)}`;

/* Preview card of every page shared on X, WhatsApp or Facebook: the site's own light, warm look and its drawings. */
export default function OGImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: PAPER, padding: '64px 72px', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div style={{ width: 64, height: 64, background: TERRA, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 46, fontWeight: 700 }}>Q</div>
          <div style={{ fontSize: 34, fontWeight: 800, color: TERRA, letterSpacing: '2px' }}>QHAWARINA</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: 74, fontWeight: 800, color: INK, lineHeight: 1.05, letterSpacing: '-1.5px' }}>La economía peruana, día a día</div>
          <div style={{ fontSize: 30, color: SOFT, maxWidth: 940, lineHeight: 1.3 }}>Precios, empleo, pobreza, clima y salud, con cifras oficiales y mediciones propias que se actualizan cada día.</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `2px solid ${RULE}`, paddingTop: 26 }}>
          <div style={{ display: 'flex', gap: '22px' }}>
            {ICONS.map(k => <img key={k} src={svg(k)} width={72} height={72} />)}
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, color: TERRA }}>qhawarina.pe</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
