/*
  Richer looks (proposed). Two independent layers, both drawn as SVG so the
  on-screen card, the PNG export and the animated video are identical.

  1. Illustrated scenes: hand-built winter illustrations that live in the
     card's margins and corners, behind the photo. They never cover faces.
  2. Photo effects that leave people untouched:
     - moods: a color grade only (light and color, no reshaping or restyling)
     - overlays: light, snow or vignette drawn over the photo, kept to the
       edges so they don't sit on faces
  Everything is deterministic (seeded), so a card looks the same every time.
*/

import { globeBack, globeFront, postcardBack, postcardFront, ribbonBack, ribbonFront } from './art2';
import { wreathFront } from './art3';
export type SceneId = 'evergreen' | 'village' | 'ornaments' | 'botanical' | 'confetti' | 'ribbon' | 'ribbonFront' | 'globe' | 'globeFront' | 'postcard' | 'postcardFront' | 'wreathFront' | 'wreathBanner';
export type MoodId = 'golden' | 'frost' | 'candle' | 'film' | 'mono';
export type OverlayId = 'bokeh' | 'snow' | 'leak' | 'vignette';

const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const f = (n: number) => n.toFixed(1);

/* ---------- Scenes (viewBox 1000 × 800, the card's own 5:4) ---------- */

function branch(cx: number, cy: number, angle: number, len: number, col: string, r: () => number) {
  // A pine sprig: a stem with paired needles fanning out.
  let s = '';
  const dx = Math.cos(angle), dy = Math.sin(angle);
  s += `<path d="M${f(cx)} ${f(cy)} L${f(cx + dx * len)} ${f(cy + dy * len)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`;
  for (let t = 0.08; t < 1; t += 0.055) {
    const px = cx + dx * len * t, py = cy + dy * len * t;
    const nl = 34 * (1 - t * 0.55) * (0.85 + r() * 0.3);
    for (const side of [-1, 1]) {
      const a = angle + side * (0.75 + r() * 0.2);
      s += `<path d="M${f(px)} ${f(py)} l${f(Math.cos(a) * nl)} ${f(Math.sin(a) * nl)}" stroke="${col}" stroke-width="3.2" stroke-linecap="round" opacity="${f(0.75 + r() * 0.25)}"/>`;
    }
  }
  return s;
}
const berries = (x: number, y: number, col: string) =>
  [[0, 0], [16, 6], [6, 18], [22, -10]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="9" fill="${col}"/><circle cx="${x + a - 3}" cy="${y + b - 3}" r="2.5" fill="#fff" opacity="0.6"/>`).join('');

function evergreen(accent: string) {
  const r = rnd(7); const g1 = '#2f5a3c', g2 = '#46754f';
  let s = '';
  // Top-left and top-right corners, and a smaller pair at the bottom corners.
  s += branch(-20, 120, -0.55, 260, g1, r) + branch(10, -20, 0.9, 220, g2, r) + branch(-30, 40, 0.15, 230, g2, r);
  s += branch(1020, 120, Math.PI + 0.55, 260, g1, r) + branch(990, -20, Math.PI - 0.9, 220, g2, r) + branch(1030, 40, Math.PI - 0.15, 230, g2, r);
  s += branch(-20, 820, -0.75, 200, g2, r) + branch(1020, 820, Math.PI + 0.75, 200, g2, r);
  s += berries(120, 70, accent) + berries(860, 70, accent) + berries(90, 740, accent) + berries(890, 740, accent);
  return s;
}

function village(accent: string) {
  const r = rnd(11); let s = '';
  for (let i = 0; i < 70; i++) { const x = r() * 1000, y = r() * 360; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.8 + r() * 1.8)}" fill="#fff" opacity="${f(0.35 + r() * 0.6)}"/>`; }
  s += `<circle cx="958" cy="30" r="19" fill="#f6ecd0"/><circle cx="950" cy="25" r="17" fill="currentColor"/>`;
  // A low band of rooftops along the very bottom edge, below the words.
  let x = -10; const base = 800;
  while (x < 1010) {
    const w = 46 + r() * 40, h = 16 + r() * 18, roof = 12 + r() * 10;
    s += `<path d="M${f(x)} ${base} V${f(base - h)} L${f(x + w / 2)} ${f(base - h - roof)} L${f(x + w)} ${f(base - h)} V${base} Z" fill="#26335c"/>`;
    s += `<path d="M${f(x - 4)} ${f(base - h + 2)} L${f(x + w / 2)} ${f(base - h - roof - 4)} L${f(x + w + 4)} ${f(base - h + 2)} L${f(x + w / 2)} ${f(base - h - roof + 8)} Z" fill="#eef3fb"/>`;
    if (r() > 0.35) s += `<rect x="${f(x + w * 0.4)}" y="${f(base - h + 6)}" width="${f(w * 0.2)}" height="8" rx="1.5" fill="${accent}" opacity="0.85"/>`;
    x += w + 6 + r() * 14;
  }
  s += `<rect x="0" y="792" width="1000" height="8" fill="#eef3fb"/>`;
  return s;
}

function ornaments(accent: string) {
  const r = rnd(5); let s = '';
  const hang = (x: number, len: number, rad: number, col: string) =>
    `<path d="M${x} -2 V${len}" stroke="${accent}" stroke-width="2.2" opacity="0.85"/>` +
    `<rect x="${x - rad * 0.32}" y="${len - 3}" width="${rad * 0.64}" height="${rad * 0.42}" rx="2" fill="${accent}"/>` +
    `<circle cx="${x}" cy="${len + rad * 1.2}" r="${rad}" fill="${col}"/>` +
    `<path d="M${x - rad * 0.95} ${len + rad * 1.05} Q${x} ${len + rad * 1.55} ${x + rad * 0.95} ${len + rad * 1.05}" stroke="${accent}" stroke-width="2.4" fill="none" opacity="0.7"/>` +
    `<ellipse cx="${x - rad * 0.38}" cy="${len + rad * 0.78}" rx="${rad * 0.22}" ry="${rad * 0.32}" fill="#fff" opacity="0.4" transform="rotate(30 ${x - rad * 0.38} ${len + rad * 0.78})"/>`;
  const cols = [accent, '#f4e7d0', '#2f5a3c'];
  // Hung in the top margin, in from both corners. Nothing reaches the photo.
  [[46, 12, 26], [112, 34, 19], [168, 6, 15], [224, 22, 12], [776, 22, 12], [832, 6, 15], [888, 34, 19], [954, 12, 26]].forEach(([x, len, rad], i) => { s += hang(x, len, rad, cols[i % cols.length]); });
  const star = (x: number, y: number, k: number, o: number) => `<path d="M${f(x)} ${f(y - k)} L${f(x + k * 0.3)} ${f(y - k * 0.3)} L${f(x + k)} ${f(y)} L${f(x + k * 0.3)} ${f(y + k * 0.3)} L${f(x)} ${f(y + k)} L${f(x - k * 0.3)} ${f(y + k * 0.3)} L${f(x - k)} ${f(y)} L${f(x - k * 0.3)} ${f(y - k * 0.3)} Z" fill="${accent}" opacity="${f(o)}"/>`;
  // Sparkles in the bottom corners only, clear of the greeting and signature.
  for (let i = 0; i < 18; i++) { const left = i % 2 === 0; const x = left ? 12 + r() * 120 : 868 + r() * 120; const y = 650 + r() * 140; s += star(x, y, 4 + r() * 6, 0.4 + r() * 0.5); }
  return s;
}

function botanical(accent: string) {
  // Gold line-art sprigs: a curved stem with almond-shaped leaves.
  const r = rnd(3);
  const leaf = (x: number, y: number, deg: number, k: number) =>
    `<path d="M0 0 C${f(k * 0.35)} ${f(-k * 0.42)} ${f(k * 0.75)} ${f(-k * 0.38)} ${f(k)} 0 C${f(k * 0.75)} ${f(k * 0.38)} ${f(k * 0.35)} ${f(k * 0.42)} 0 0 Z M0 0 L${f(k * 0.85)} 0" transform="translate(${f(x)} ${f(y)}) rotate(${f(deg)})" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const sprig = (x: number, y: number, a: number, len: number, bend: number) => {
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    const qx = x + Math.cos(a) * len * 0.5 - Math.sin(a) * bend, qy = y + Math.sin(a) * len * 0.5 + Math.cos(a) * bend;
    let p = `<path d="M${f(x)} ${f(y)} Q${f(qx)} ${f(qy)} ${f(ex)} ${f(ey)}" stroke="${accent}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    for (let t = 0.14; t <= 0.96; t += 0.13) {
      const px = (1 - t) ** 2 * x + 2 * (1 - t) * t * qx + t * t * ex, py = (1 - t) ** 2 * y + 2 * (1 - t) * t * qy + t * t * ey;
      const tx = 2 * (1 - t) * (qx - x) + 2 * t * (ex - qx), ty = 2 * (1 - t) * (qy - y) + 2 * t * (ey - qy);
      const deg = (Math.atan2(ty, tx) * 180) / Math.PI;
      const k = 30 * (1 - t * 0.45) * (0.9 + r() * 0.2);
      p += leaf(px, py, deg - 52, k) + leaf(px, py, deg + 52, k);
    }
    return p + leaf(ex, ey, (Math.atan2(ey - qy, ex - qx) * 180) / Math.PI, 26);
  };
  return sprig(-6, 70, 0.32, 240, 26) + sprig(30, -8, 1.2, 170, -18)
    + sprig(1006, 70, Math.PI - 0.32, 240, -26) + sprig(970, -8, Math.PI - 1.2, 170, 18)
    + sprig(-6, 796, -0.42, 190, -20) + sprig(1006, 796, Math.PI + 0.42, 190, 20);
}

function confetti(accent: string) {
  // Bold, flat shapes for the playful direction: circles, stars and squiggles at the edges.
  const r = rnd(17); let s = '';
  const cols = [accent, '#fff4d1', '#1f6f4a', '#2b3a8c', '#ff9ec7'];
  const star = (x: number, y: number, k: number, c: string, rot: number) => {
    let d = ''; for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? k * 0.45 : k; d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)} `; }
    return `<path d="${d}Z" fill="${c}" transform="rotate(${rot} ${x} ${y})"/>`;
  };
  const spots: [number, number][] = [[60, 70], [170, 40], [880, 60], [950, 170], [40, 720], [140, 770], [930, 740], [820, 780], [500, 30], [520, 785]];
  spots.forEach(([x, y], i) => {
    const c = cols[i % cols.length], k = 18 + r() * 22;
    if (i % 3 === 0) s += star(x, y, k * 1.3, c, r() * 40);
    else if (i % 3 === 1) s += `<circle cx="${x}" cy="${y}" r="${f(k)}" fill="${c}"/>`;
    else s += `<path d="M${x - 40} ${y} q20 -26 40 0 t40 0" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  });
  return s;
}

export function sceneSvg(id: SceneId, bg: string, accent: string) {
  const body = id === 'wreathFront' ? wreathFront(accent) : id === 'wreathBanner' ? wreathFront(accent, true) : id === 'postcard' ? postcardBack(accent) : id === 'postcardFront' ? postcardFront(accent) : id === 'ribbon' ? ribbonBack(accent) : id === 'ribbonFront' ? ribbonFront(accent) : id === 'globe' ? globeBack(accent) : id === 'globeFront' ? globeFront(accent) : id === 'evergreen' ? evergreen(accent) : id === 'village' ? village(accent) : id === 'ornaments' ? ornaments(accent) : id === 'confetti' ? confetti(accent) : botanical(accent);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="2000" height="1600" preserveAspectRatio="xMidYMid slice" style="color:${bg}">${body}</svg>`;
}

/* ---------- Photo effects ---------- */

export const MOODS: Record<MoodId, { name: string; filter: string; tint?: string }> = {
  golden: { name: 'Golden hour', filter: 'sepia(0.14) saturate(1.18) brightness(1.04) hue-rotate(-5deg)', tint: 'rgba(255,170,80,0.16)' },
  frost: { name: 'Frosty', filter: 'saturate(0.82) brightness(1.06) contrast(1.02)', tint: 'rgba(150,190,255,0.18)' },
  candle: { name: 'Candlelight', filter: 'sepia(0.2) saturate(1.1) brightness(0.98) contrast(1.05)', tint: 'rgba(255,140,60,0.12)' },
  film: { name: 'Film', filter: 'contrast(1.08) saturate(0.88) sepia(0.12) brightness(1.02)' },
  mono: { name: 'Black and white', filter: 'grayscale(1) contrast(1.08) brightness(1.03)' },
};
export const OVERLAYS: Record<OverlayId, { name: string }> = {
  bokeh: { name: 'Bokeh lights' }, snow: { name: 'Falling snow' }, leak: { name: 'Warm light' }, vignette: { name: 'Soft vignette' },
};

/** Filter for the photo pixels: existing light/warmth, then the mood's grade. */
export const moodFilter = (mood: MoodId | null | undefined) => (mood ? ` ${MOODS[mood].filter}` : '');

/** Mood tint and overlay as one SVG. viewBox 1000 × 700, sliced to the photo box. */
export function fxSvg(mood: MoodId | null | undefined, overlay: OverlayId | null | undefined) {
  const tint = mood && MOODS[mood].tint;
  if (!tint && !overlay) return null;
  const r = rnd(23); let s = '';
  s += `<defs><radialGradient id="b"><stop offset="0" stop-color="#fff6d8" stop-opacity="0.9"/><stop offset="0.55" stop-color="#ffd98a" stop-opacity="0.35"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="v" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>`
    + `<radialGradient id="l" cx="0" cy="0" r="1"><stop offset="0" stop-color="#ffb36b" stop-opacity="0.55"/><stop offset="0.6" stop-color="#ff8a4c" stop-opacity="0.12"/><stop offset="1" stop-color="#ff8a4c" stop-opacity="0"/></radialGradient></defs>`;
  if (tint) s += `<rect width="1000" height="700" fill="${tint}"/>`;
  if (overlay === 'bokeh') {
    // Soft points of light along the top and the outer edges, away from the middle.
    for (let i = 0; i < 26; i++) {
      const edge = r(); const x = edge < 0.5 ? r() * 1000 : (r() < 0.5 ? r() * 160 : 840 + r() * 160);
      const y = edge < 0.5 ? r() * 130 : r() * 700;
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(14 + r() * 30)}" fill="url(#b)" opacity="${f(0.45 + r() * 0.45)}"/>`;
    }
  } else if (overlay === 'snow') {
    for (let i = 0; i < 120; i++) { const x = r() * 1000, y = r() * 700; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.2 + r() * 3.4)}" fill="#fff" opacity="${f(0.45 + r() * 0.5)}"/>`; }
  } else if (overlay === 'leak') {
    s += `<rect width="1000" height="700" fill="url(#l)"/>`;
  } else if (overlay === 'vignette') {
    s += `<rect width="1000" height="700" fill="url(#v)"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700" width="2000" height="1400" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}

/* ---------- Canvas helpers for the export ---------- */

const cache = new Map<string, Promise<HTMLImageElement>>();
export function svgImage(svg: string) {
  let p = cache.get(svg);
  if (!p) {
    p = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
    cache.set(svg, p);
  }
  return p;
}
/** drawImage with "cover" cropping, like preserveAspectRatio slice. */
export function drawCover(x: CanvasRenderingContext2D, img: HTMLImageElement, r: { x: number; y: number; w: number; h: number }) {
  const s = Math.max(r.w / img.width, r.h / img.height);
  const sw = r.w / s, sh = r.h / s;
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, r.x, r.y, r.w, r.h);
}
