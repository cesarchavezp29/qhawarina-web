'use client';

/* A few seconds of falling rain when the rainfall page opens, then it fades away. Drawn on a canvas over the page,
   it never takes clicks, and it is skipped for visitors who ask their device for reduced motion. */
import { useEffect, useRef, useState } from 'react';

export default function RainIntro({ seconds = 4 }: { seconds?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setDone(true); return; }
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => { c.width = window.innerWidth * dpr; c.height = window.innerHeight * dpr; };
    resize(); window.addEventListener('resize', resize);
    const n = Math.round(Math.min(220, window.innerWidth / 6));
    const drops = Array.from({ length: n }, () => ({
      x: Math.random(), y: Math.random() * -1, v: 0.9 + Math.random() * 0.9, l: 10 + Math.random() * 18, a: 0.18 + Math.random() * 0.3,
    }));
    const splashes: { x: number; y: number; r: number; a: number }[] = [];
    const t0 = performance.now();
    let raf = 0, last = t0;
    const tick = (now: number) => {
      const dt = Math.min(48, now - last) / 16.7; last = now;
      const t = (now - t0) / 1000;
      const fade = t < seconds - 1 ? 1 : Math.max(0, seconds - t);
      const W = c.width, H = c.height;
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      for (const d of drops) {
        d.y += (d.v * 0.022) * dt;
        const x = d.x * W - d.y * H * 0.08, y = d.y * H;
        if (y > H * (0.82 + d.x * 0.15)) {
          if (Math.random() < 0.5) splashes.push({ x, y, r: 1, a: 0.35 });
          d.y = Math.random() * -0.3; d.x = Math.random() * 1.1;
          if (t > seconds - 1.2) d.y = -5;                       // stop new drops before the end
          continue;
        }
        ctx.strokeStyle = `rgba(70, 110, 140, ${d.a * fade})`;
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.l * dpr * 0.16, y - d.l * dpr); ctx.stroke();
      }
      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i]; s.r += 0.6 * dt; s.a -= 0.025 * dt;
        if (s.a <= 0) { splashes.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(70, 110, 140, ${s.a * fade})`; ctx.lineWidth = dpr;
        ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * 2.2 * dpr, s.r * 0.7 * dpr, 0, 0, Math.PI * 2); ctx.stroke();
      }
      if (t < seconds) raf = requestAnimationFrame(tick); else setDone(true);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [seconds]);
  if (done) return null;
  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 w-full h-full pointer-events-none" style={{ zIndex: 40 }} />;
}
