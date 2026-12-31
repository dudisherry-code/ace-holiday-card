/*
  "Bring your card to life" (proposed; stands in for Ace's observed Animate).
  The approved card is drawn once as an image, then gentle snowfall or
  twinkling lights are layered on top. The card itself never changes, and
  nothing moves inside the photo. Download records a real 6-second WebM in
  the browser with MediaRecorder.
*/
import { renderCardPng } from './exportPng';
import type { Card, Version } from '../state/session';

export type Effect = 'alive' | 'snow' | 'lights' | 'sparkle' | 'zoom' | 'confetti';


export const EFFECT_NAME: Record<Effect, string> = { alive: 'Bring it to life', snow: 'Snowfall', lights: 'Twinkling lights', sparkle: 'Sparkles', zoom: 'Gentle zoom', confetti: 'Confetti' };
export const EFFECT_NOTE: Record<Effect, string> = { alive: 'only your photo moves, inside its frame', snow: 'only the snow moves', lights: 'only the lights twinkle', sparkle: 'only the sparkles twinkle', zoom: 'the card moves gently closer and back', confetti: 'only the confetti falls' };
export const LOOP = 6; // seconds, so the video loops seamlessly

export async function cardBitmap(card: Card, version?: Version) {
  return createImageBitmap(await renderCardPng(card, version));
}

// Deterministic particles, so preview and video match.
const rand = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
const FLAKES = Array.from({ length: 90 }, (_, i) => ({ x: rand(i), y: rand(i + 300), r: 0.0025 + rand(i + 600) * 0.0055, drift: rand(i + 900) * 2 - 1, laps: 1 + Math.floor(rand(i + 1200) * 2) }));
const BULBS = 16;
const COLORS = ['#ffd27a', '#ff8f7a', '#9fd8ff', '#c9f7a6', '#ffe9b8'];
const STARS = Array.from({ length: 34 }, (_, i) => ({ x: rand(i + 50), y: rand(i + 80), s: 0.006 + rand(i + 110) * 0.012, ph: rand(i + 140) }));
const PAPER = Array.from({ length: 70 }, (_, i) => ({ x: rand(i + 2000), y: rand(i + 2300), w: 0.006 + rand(i + 2600) * 0.008, spin: rand(i + 2900) * 2 - 1, c: i % COLORS.length, laps: 1 + Math.floor(rand(i + 3200) * 2) }));
const CONFETTI = ['#e8b04a', '#d9534f', '#5aa9e6', '#7cc47f', '#c58bd8'];

export function drawFrame(x: CanvasRenderingContext2D, img: ImageBitmap, t: number, w: number, h: number, effect: Effect) {
  x.clearRect(0, 0, w, h);
  const p = (t % LOOP) / LOOP;
  if (effect === 'zoom') {
    // A slow push-in and back, seamless over the loop.
    const z = 1 + 0.045 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2));
    x.drawImage(img, (w - w * z) / 2, (h - h * z) / 2, w * z, h * z);
    return;
  }
  x.drawImage(img, 0, 0, w, h);
  if (effect === 'sparkle') {
    for (const st of STARS) {
      const a = Math.max(0, Math.sin((p * 2 + st.ph) * Math.PI * 2));
      if (a < 0.05) continue;
      const cx = st.x * w, cy = st.y * h, r = st.s * w * (0.6 + 0.4 * a);
      x.globalAlpha = a; x.fillStyle = '#fff8e0'; x.shadowColor = '#ffe9a8'; x.shadowBlur = r * 2;
      x.beginPath();
      for (let k = 0; k < 8; k++) { const ang = (k * Math.PI) / 4; const rr = k % 2 ? r * 0.28 : r; x.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); }
      x.closePath(); x.fill();
    }
    x.globalAlpha = 1; x.shadowBlur = 0;
    return;
  }
  if (effect === 'confetti') {
    for (const c of PAPER) {
      const y = ((c.y + p * c.laps) % 1) * (h * 1.1) - h * 0.05;
      const xx = (c.x + Math.sin((p * c.laps + c.x) * Math.PI * 2) * 0.02) * w;
      x.save(); x.translate(xx, y); x.rotate((p * c.laps * 2 + c.spin) * Math.PI * 2);
      x.fillStyle = CONFETTI[c.c]; x.globalAlpha = 0.9;
      x.fillRect(-c.w * w / 2, -c.w * w / 4, c.w * w, c.w * w / 2);
      x.restore();
    }
    x.globalAlpha = 1;
    return;
  }
  if (effect === 'snow') {
    for (const f of FLAKES) {
      const y = ((f.y + p * f.laps) % 1) * (h * 1.08) - h * 0.04;
      const xx = (f.x + Math.sin((p * f.laps + f.x) * Math.PI * 2) * 0.012 * f.drift) * w;
      const r = f.r * w;
      x.beginPath(); x.arc(xx, y, r, 0, Math.PI * 2);
      x.fillStyle = `rgba(255,255,255,${0.55 + f.r * 50})`;
      x.shadowColor = 'rgba(255,255,255,0.6)'; x.shadowBlur = r * 1.5;
      x.fill();
    }
    x.shadowBlur = 0;
  } else {
    // A string of lights along the top edge, in the card's margin.
    const y0 = h * 0.018, sag = h * 0.02;
    x.strokeStyle = 'rgba(40,30,20,0.55)'; x.lineWidth = Math.max(1, w * 0.0015);
    x.beginPath();
    for (let i = 0; i <= 60; i++) { const u = i / 60; const yy = y0 + Math.sin(u * Math.PI * 3) ** 2 * sag; if (i) x.lineTo(u * w, yy); else x.moveTo(0, yy); }
    x.stroke();
    for (let i = 0; i < BULBS; i++) {
      const u = (i + 0.5) / BULBS;
      const yy = y0 + Math.sin(u * Math.PI * 3) ** 2 * sag + h * 0.008;
      const on = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin((p * 3 + rand(i) ) * Math.PI * 2));
      const r = w * 0.0105;
      x.globalAlpha = on; x.fillStyle = COLORS[i % COLORS.length];
      x.shadowColor = COLORS[i % COLORS.length]; x.shadowBlur = r * 3 * on;
      x.beginPath(); x.ellipse(u * w, yy + r, r * 0.75, r, 0, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1; x.shadowBlur = 0;
  }
}

/** "Bring it to life" as a real video: the card rendered at 24 points of the drift, cross-faded at 30 fps. */
export async function recordAlive(card: Card): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined') return null;
  const K = 24, a = card.adjust;
  const frames: ImageBitmap[] = [];
  for (let k = 0; k < K; k++) {
    const q = (1 - Math.cos((k / K) * Math.PI * 2)) / 2; // 0 → 1 → 0, like the CSS drift
    frames.push(await createImageBitmap(await renderCardPng({ ...card, adjust: { ...a, zoom: a.zoom * (1.04 + 0.05 * q), x: a.x - 1 + 2.2 * q, y: a.y + 0.6 - 1.4 * q } })));
  }
  const w = 1000, h = Math.round(1000 * frames[0].height / frames[0].width); // the card's own shape (square frames, 5:4 others)
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) return null;
  x.drawImage(frames[0], 0, 0, w, h);
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((res) => { rec.onstop = () => res(); });
  rec.start(500);
  const t0 = performance.now();
  await new Promise<void>((res) => {
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      const f = ((t % LOOP) / LOOP) * K, i = Math.floor(f) % K, j = (i + 1) % K;
      x.globalAlpha = 1; x.drawImage(frames[i], 0, 0, w, h);
      x.globalAlpha = f - Math.floor(f); x.drawImage(frames[j], 0, 0, w, h); x.globalAlpha = 1;
      if (t < LOOP) setTimeout(tick, 1000 / 30); else res();
    };
    tick();
  });
  rec.stop();
  await done;
  return new Blob(chunks, { type: 'video/webm' });
}

/** Records one seamless loop as a real WebM. Takes LOOP seconds. */
export async function recordVideo(img: ImageBitmap, effect: Effect): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined') return null;
  const w = 1000, h = Math.round(1000 * img.height / img.width);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  drawFrame(x, img, 0, w, h, effect);
  const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) return null;
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((res) => { rec.onstop = () => res(); });
  rec.start(500);
  const t0 = performance.now();
  await new Promise<void>((res) => {
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      drawFrame(x, img, Math.min(t, LOOP), w, h, effect);
      if (t < LOOP) setTimeout(tick, 1000 / 30); else res();
    };
    tick();
  });
  rec.stop();
  await done;
  return new Blob(chunks, { type: 'video/webm' });
}
