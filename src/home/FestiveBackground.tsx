/*
  Homepage background: Ace's summer landscape turns into the snowy night.

  - Every visit to the homepage plays it, including New chat. It runs once per
    mount: ordinary re-renders never restart it.
  - Day first: a 48 px inline preview paints instantly (no white or blank
    frame), then the full day still, which is preloaded with high priority.
  - The night still is decoded and the video buffered before anything moves.
    Sherry's video (5.5 s, fixed camera) plays day → night; if it can't, the
    two stills crossfade. The night still then stays, static.
  - Reduced motion: the night still straight away.
  - After the night settles, a sparse snowfall runs behind the interface.
    It stops when the homepage unmounts and with reduced motion.
  - Decorative only: no pointer events, no focus, hidden from assistive tech.
*/
import { useEffect, useRef, useState } from 'react';
import { BACKGROUND } from './festiveState';
import { DAY_PLACEHOLDER, NIGHT_PLACEHOLDER } from './placeholders';
import './festive.css';

const decode = (src: string) => { const i = new Image(); i.src = src; return i.decode().catch(() => undefined); };
// The day still first, at module load; the night still after it.
const dayReady = decode(BACKGROUND.day);
const nightReady = dayReady.then(() => decode(BACKGROUND.night));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIDEO_WAIT_MS = 5000; // longest we wait for the video before crossfading the stills instead

type Phase = 'day' | 'video' | 'settle' | 'turning' | 'night';

export function FestiveBackground() {
  const [still] = useState(reduced);
  const [phase, setPhase] = useState<Phase>(still ? 'night' : 'day');
  const [dayLoaded, setDayLoaded] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (still) return;
    let alive = true, timer = 0;
    const fallback = () => { if (alive) setPhase((p) => (p === 'day' ? 'turning' : p)); };
    nightReady.then(() => {
      if (!alive) return;
      const v = video.current;
      if (!v) { fallback(); return; }
      timer = window.setTimeout(fallback, VIDEO_WAIT_MS);
      const start = () => {
        clearTimeout(timer);
        v.currentTime = 0;
        v.play().then(() => { if (alive) setPhase((p) => (p === 'day' ? 'video' : p)); }).catch(fallback);
      };
      if (v.readyState >= 4) start(); else v.addEventListener('canplaythrough', start, { once: true });
      v.addEventListener('error', fallback, { once: true });
    });
    return () => { alive = false; clearTimeout(timer); };
  }, [still]);

  return (
    <div className={`festive is-${phase}`} aria-hidden="true"
      style={{ backgroundImage: `url(${phase === 'night' ? NIGHT_PLACEHOLDER : DAY_PLACEHOLDER})` }}>
      {!still && <img className={`festive-layer festive-day${dayLoaded ? ' is-loaded' : ''}`} src={BACKGROUND.day} alt="" fetchPriority="high" onLoad={() => setDayLoaded(true)} />}
      {!still && phase !== 'night' && phase !== 'turning' && (
        <video ref={video} className="festive-layer festive-video" src={BACKGROUND.video} muted playsInline preload="auto"
          disablePictureInPicture tabIndex={-1} onEnded={() => setPhase('settle')} />
      )}
      <img className="festive-layer festive-night" src={BACKGROUND.night} alt="" decoding="async"
        onTransitionEnd={(e) => { if (e.propertyName === 'opacity') setPhase('night'); }} />
      {phase === 'night' && !still && <Snow />}
    </div>
  );
}

/** Sparse, slow snow on one small canvas. ~40 flakes, paused when the tab is hidden. */
function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const x = c.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0, last = performance.now();
    const size = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    const flakes = Array.from({ length: 42 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 1.6, v: 10 + Math.random() * 18, p: Math.random() * 6.28, a: 0.35 + Math.random() * 0.4 }));
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      x.clearRect(0, 0, w, h);
      x.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.v * dt; f.p += dt * 0.6; f.x += Math.sin(f.p) * 0.25;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        x.globalAlpha = f.a; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', size); document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return <canvas ref={ref} className="festive-snow" />;
}
