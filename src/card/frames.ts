/*
  Painted frame cards (December 31): six high-resolution PNG frames Sherry
  supplied (assets/frames, used as is, never re-encoded). Each has an opaque
  white photo window. A mask of that window (assets/frames/masks, generated
  from the white pixels by flood fill, with a soft edge) clips her photo, so
  anything painted over the window, like a bow or a sprig, stays in front.

  Layers stay separate: frame art, photo (her original, cropped around the
  faces), dedication (a name, per person), greeting and signature. Changing
  the name never touches the design.
*/
import type { Card } from '../state/session';
import { FONTS, type FontId } from '../data/looks';
import { FACES } from '../data/faces';
import classic from '../assets/frames/classic-green.png';
import ribbon from '../assets/frames/ribbon-scallop.png';
import watercolor from '../assets/frames/watercolor-foliage.png';
import vintage from '../assets/frames/vintage-postcard.png';
import winter from '../assets/frames/winter-landscape.png';
import night from '../assets/frames/night-village.png';
import santa from '../assets/frames/santa-garland.png';
import mClassic from '../assets/frames/masks/classic-green.png';
import mRibbon from '../assets/frames/masks/ribbon-scallop.png';
import mWatercolor from '../assets/frames/masks/watercolor-foliage.png';
import mVintage from '../assets/frames/masks/vintage-postcard.png';
import mWinter from '../assets/frames/masks/winter-landscape.png';
import mNight from '../assets/frames/masks/night-village.png';
import mSanta from '../assets/frames/masks/santa-garland.png';

export type FrameId = 'santa-garland' | 'classic-green' | 'ribbon-scallop' | 'watercolor-foliage' | 'vintage-postcard' | 'winter-landscape' | 'night-village';
type Box = [number, number, number, number]; // x0, y0, x1, y1 in frame pixels

export type Frame = {
  id: FrameId; src: string; mask: string; size: number;
  window: Box;          // the white opening (measured from the mask)
  round?: boolean;      // circular window: keep faces nearer the middle
  text: Box;            // the space the frame leaves for text
  ink: string;          // greeting color
  soft: string;         // dedication and signature color
  rule: string;         // the small divider
  greet: number;        // largest greeting size, in % of card width
};

const S = 1254;
export const FRAMES: Record<FrameId, Frame> = {
  'classic-green':      { id: 'classic-green', src: classic, mask: mClassic, size: S, window: [61, 225, 654, 847], round: true, text: [700, 360, 1180, 760], ink: '#22452e', soft: '#7b5a2a', rule: '#c39a4a', greet: 8.4 },
  'ribbon-scallop':     { id: 'ribbon-scallop', src: ribbon, mask: mRibbon, size: S, window: [71, 228, 667, 1076], text: [708, 380, 1188, 900], ink: '#8e1b21', soft: '#6b4a2b', rule: '#c79a8a', greet: 8.2 },
  'watercolor-foliage': { id: 'watercolor-foliage', src: watercolor, mask: mWatercolor, size: S, window: [51, 255, 720, 943], round: true, text: [752, 380, 1214, 720], ink: '#3a5a3e', soft: '#6f6a4a', rule: '#c5a25a', greet: 7.6 },
  'vintage-postcard':   { id: 'vintage-postcard', src: vintage, mask: mVintage, size: S, window: [114, 221, 652, 995], text: [712, 400, 1190, 940], ink: '#8a2a20', soft: '#5e4a33', rule: '#b9935a', greet: 8.6 },
  'winter-landscape':   { id: 'winter-landscape', src: winter, mask: mWinter, size: S, window: [90, 167, 641, 979], text: [680, 300, 1196, 800], ink: '#2b4166', soft: '#5d6b82', rule: '#c9a15a', greet: 8.2 },
  // Sherry's Santa frame (Dec 31): the classic garland with a watercolor Santa; text sits above him.
  'santa-garland':      { id: 'santa-garland', src: santa, mask: mSanta, size: S, window: [61, 225, 654, 847], round: true, text: [700, 300, 1190, 680], ink: '#8e1b21', soft: '#6b4a2b', rule: '#c39a4a', greet: 8.2 },
  'night-village':      { id: 'night-village', src: night, mask: mNight, size: S, window: [74, 111, 614, 924], text: [690, 360, 1170, 860], ink: '#1f2c52', soft: '#5a5f78', rule: '#c9a24f', greet: 8.2 },
};

/** Window and text boxes as fractions of the card. */
export const frac = (f: Frame, b: Box) => ({ l: b[0] / f.size, t: b[1] / f.size, w: (b[2] - b[0]) / f.size, h: (b[3] - b[1]) / f.size });

/**
  Where to crop her photo inside the window: centered on the faces (detected
  in each photo), with a little headroom. Returns object-position percentages.
*/
export function focusFor(photo: number, f: Frame): { x: number; y: number } {
  const d = FACES[photo];
  if (!d) return { x: 50, y: 40 };
  const [W, H, faces] = d;
  const x0 = Math.min(...faces.map((b) => b[0])), x1 = Math.max(...faces.map((b) => b[0] + b[2]));
  const y0 = Math.min(...faces.map((b) => b[1])), y1 = Math.max(...faces.map((b) => b[1] + b[3]));
  const win = frac(f, f.window), A = win.w / win.h, P = W / H;
  const pos = (center: number, vis: number) => vis >= 1 ? 50 : Math.max(0, Math.min(100, ((center - vis / 2) / (1 - vis)) * 100));
  return {
    x: P > A ? pos(((x0 + x1) / 2) / W, A / P) : 50,
    y: P < A ? pos(((y0 + y1) / 2 - (y1 - y0) * 0.08) / H, P / A) : 50,
  };
}

/** Whether every face fits the window (a circle loses its corners). Used to recommend true matches only. */
export function fits(photo: number, f: Frame) {
  const d = FACES[photo];
  if (!d) return false;
  const [W, H, faces] = d;
  const win = frac(f, f.window), A = win.w / win.h, P = W / H;
  const vw = P > A ? H * A : W, vh = P < A ? W / A : H; // visible part, in photo pixels
  const { x, y } = focusFor(photo, f);
  const left = (W - vw) * x / 100, top = (H - vh) * y / 100;
  const cx = left + vw / 2, cy = top + vh / 2, r = Math.min(vw, vh) / 2;
  return faces.every(([fx, fy, fw, fh]) => {
    // the face plus room for hair and chin
    const b = [fx - fw * 0.15, fy - fh * 0.3, fx + fw * 1.15, fy + fh * 1.15];
    if (b[0] < left || b[2] > left + vw || b[1] < top || b[3] > top + vh) return false;
    // In a circle, the face (as a circle with room for hair) must sit inside the window.
    return !f.round || Math.hypot(fx + fw / 2 - cx, fy + fh / 2 - cy) + Math.max(fw, fh) * 0.62 <= r;
  });
}

/* ---------- Text that fits: the greeting wraps to at most two balanced lines and shrinks before it ever overlaps the art ---------- */

let ctx: CanvasRenderingContext2D | null = null;
const measure = (text: string, css: string) => { ctx ??= document.createElement('canvas').getContext('2d'); ctx!.font = css; return ctx!.measureText(text).width; };
export const fontCss = (font: FontId, px: number) => { const F = FONTS[font]; return `${F.style ?? 'normal'} ${F.weight} ${px}px ${F.family}`; };

/** Sizes are in % of the card width (cqw). Measured at a 1000 px card. */
export function fitText(text: string, font: FontId, boxW: number, max: number, min: number, lines = 2): { size: number; lines: string[] } {
  const F = FONTS[font];
  const t = F.upper ? text.toUpperCase() : text;
  const words = t.split(/\s+/).filter(Boolean);
  const wrap = (css: string, limit: number) => {
    const out: string[] = []; let cur = '';
    for (const w of words) { const next = cur ? `${cur} ${w}` : w; if (cur && measure(next, css) > limit) { out.push(cur); cur = w; } else cur = next; }
    if (cur) out.push(cur);
    return out;
  };
  for (let s = max; s >= min; s -= 0.2) {
    const css = fontCss(font, s * 10), limit = boxW * 1000;
    const oneLine = measure(t, css) <= limit;
    if (oneLine) return { size: s, lines: [t] };
    // A short greeting stays large on one line; it breaks only once it would get much smaller.
    if (s > max * 0.86 && words.length <= 3) continue;
    const got = wrap(css, limit);
    if (got.length > lines || got.some((l) => measure(l, css) > limit)) continue;
    if (got.length === 2) {
      // the most balanced two-line break
      let best = got, diff = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
        const wa = measure(a, css), wb = measure(b, css);
        if (wa <= limit && wb <= limit && Math.abs(wa - wb) < diff) { best = [a, b]; diff = Math.abs(wa - wb); }
      }
      return { size: s, lines: best };
    }
    return { size: s, lines: got };
  }
  return { size: min, lines: wrap(fontCss(font, min * 10), boxW * 1000) };
}

export const SIZE_K = { S: 0.86, M: 1, L: 1.12 } as const;

/** The text block for a frame card, shared by the card on screen and the PNG export. */
export function frameText(card: Card, f: Frame, greeting: string, to?: string) {
  const box = frac(f, f.text);
  const k = SIZE_K[card.size] * (card.scale?.greeting ?? 1);
  const fitGreeting = (max: number) => fitText(greeting, card.font, box.w * 0.94, max, 3.4, 3);
  let g = fitGreeting(f.greet * k);
  const sigSize = 2.5 * (card.scale?.signature ?? 1);
  const sig = card.signature ? fitText(card.signature, 'italic', box.w, sigSize, 1.6, 2) : null;
  const ded = to ? fitText(`For ${to}`, 'italic', box.w * 0.9, 3.3, 1.8, 1) : null;
  // A name adds a line. The greeting gets smaller until everything fits, so the signature never reaches the art below.
  if (ded) {
    const height = () => ded.size * 1.25 + g.size * 1.08 * g.lines.length + 0.16 + (sig ? sig.size * 1.3 * sig.lines.length + 1.5 : 0) + 3;
    while (height() > box.h * 100 && g.size > 3.4) g = fitGreeting(g.size - 0.2);
  }
  return { box, greeting: g, signature: sig, dedication: ded };
}
