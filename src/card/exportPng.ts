/*
  Draws the layered card into a real PNG so Download saves an actual file.
  It mirrors CardView's layout at 2000 × 1600.
*/
import { FONTS, LOOKS } from '../data/looks';
import { photoSrc } from '../data/effects';
import type { Card, Version } from '../state/session';
import { drawCover, fxSvg, moodFilter, sceneSvg, svgImage } from './art';
import { frameArt } from './art3';
import { FRAMES, focusFor, frac, frameText, fontCss as frameFont } from './frames';
import { photoById } from '../data/photos';

const W = 2000, H = 1600;
const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export async function renderCardPng(card: Card, version?: Version): Promise<Blob> {
  const look = LOOKS[card.look];
  if (look.frame) return renderFramePng(card, version);
  const font = FONTS[card.font];
  const greeting = (version?.greeting ?? card.greeting)[FONTS[card.font].upper ? 'toUpperCase' : 'toString']();
  const photos = version?.photo != null ? [version.photo, ...card.photos.slice(1)] : card.photos;
  const u = W / 100; // 1cqw
  const size = { S: 6.5, M: 8.5, L: 10.5 }[card.size] * u;

  await document.fonts.load(`${font.style ?? 'normal'} ${font.weight} ${Math.round(size)}px ${font.family}`);
  await document.fonts.load(`400 ${Math.round(3.1 * u)}px Poppins`);
  await document.fonts.load(`600 ${Math.round(3 * u)}px Poppins`);
  await document.fonts.load(`600 ${Math.round(4 * u)}px 'Dancing Script'`);

  GS = card.scale?.greeting ?? 1; SS = card.scale?.signature ?? 1;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  FRAME_IMG = card.frameImage ?? null; NOTE = card.note?.trim() ? { text: card.note.trim(), ink: card.ink ?? look.ink } : null;
  const frame = card.frame ?? look.bg;
  const ink = card.ink ?? look.ink;

  x.fillStyle = frame; x.fillRect(0, 0, W, H);
  if (card.look === 'snowy') {
    x.fillStyle = 'rgba(255,255,255,0.9)';
    for (let yy = 0; yy < H; yy += 6.5 * u) for (let xx = 0; xx < W; xx += 6 * u) { x.beginPath(); x.arc(xx + 3 * u, yy + 3 * u, 0.35 * u, 0, 7); x.fill(); }
  }
  if (card.look === 'cozy') { x.fillStyle = look.accent; x.fillRect(0, 0, W, 3 * u); }
  if (card.bgImage) drawCover(x, await load(card.bgImage), { x: 0, y: 0, w: W, h: H });
  else if (look.scene && (card.layout ?? 'framed') !== 'full') drawCover(x, await svgImage(sceneSvg(look.scene, frame, look.accent)), { x: 0, y: 0, w: W, h: H });

  const layout = card.layout ?? 'framed';
  if (layout === 'wreath') {
    // The whole photo, the garland over its edges, then the greeting on the banner (WREATH_BANNER in art3.ts).
    const id = photos.find((p): p is number => p != null);
    const r = { x: 0, y: 0, w: W, h: H };
    if (id != null) await photoInto(x, card, id, r, () => x.rect(0, 0, W, H), u);
    const art = frameArt(card.look);
    drawCover(x, art ? await load(art) : await svgImage(sceneSvg('wreathFront', frame, look.accent)), r);
    if (art) drawCover(x, await svgImage(sceneSvg('wreathBanner', frame, look.accent)), r);
    const k = { S: 0, M: 1, L: 2 }[card.size];
    const size = [4.6, 5.4, 6.2][k] * u;
    const sig = card.signature ? 1.7 * u * SS : 0;
    const cy = 62.4 * u + 4.6 * u - (sig ? sig * 0.7 : 0);
    x.font = fontCss(font, size); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (look.foil && !card.ink) {
      const g = x.createLinearGradient(0, cy - size / 2, 0, cy + size / 2);
      [[0, '#fbeab0'], [0.34, '#e2b85a'], [0.56, '#a4731f'], [0.74, '#d9ad55'], [1, '#f6dc93']].forEach(([o, c]) => g.addColorStop(o as number, c as string));
      x.save(); x.fillStyle = 'rgba(70,40,8,0.45)'; x.fillText(greeting, W / 2, cy + 0.12 * u, 42 * u); x.restore(); x.font = fontCss(font, size);
      x.fillStyle = g;
    } else x.fillStyle = ink;
    x.fillText(greeting, W / 2, cy, 42 * u);
    if (sig) { x.font = `500 ${sig}px Poppins`; x.fillStyle = '#6b4a1c'; try { (x as unknown as { letterSpacing: string }).letterSpacing = `${0.16 * sig}px`; } catch { /* */ } x.fillText(card.signature.toUpperCase(), W / 2, cy + size * 0.62 + sig * 0.7, 42 * u); try { (x as unknown as { letterSpacing: string }).letterSpacing = '0px'; } catch { /* */ } }
    x.textBaseline = 'alphabetic';
    return await finish(undefined, c);
  }
  if (layout === 'arch' || layout === 'globe' || layout === 'painted' || layout === 'cinema' || layout === 'postcard') {
    await drawRich(x, card, layout, photos, greeting, font, look, ink, frame, u);
    if (look.front) drawCover(x, await svgImage(sceneSvg(look.front, frame, look.accent)), { x: 0, y: 0, w: W, h: H });
    return await finish(undefined, c);
  }
  if (layout === 'editorial' || layout === 'collage' || layout === 'graphic' || layout === 'polaroid') { await drawDirection(x, card, layout, photos, font.upper ? greeting.toUpperCase() : greeting, font, look, ink, u); return await finish(undefined, c); }
  if (layout !== 'framed') return await finish(await drawAlt(x, card, layout, photos, greeting, size, font, look, ink, frame, u), c);
  const pad = look.pad ? look.pad[1] * u : card.look === 'modern' ? 3.5 * u : 5 * u;
  const top = look.pad ? look.pad[0] * u : card.look === 'cozy' ? 7 * u : pad;
  const bottom = look.pad ? look.pad[2] * u : 3.5 * u;
  const textH = (card.place === 'below' ? size * 1.15 : 0) + (card.signature ? 4.5 * u : 0) + 3 * u;
  const inset = card.look === 'classic' ? 1.6 * u : 0;
  const box = { x: pad + inset, y: top + inset, w: W - 2 * (pad + inset), h: H - top - inset * 2 - textH - bottom };

  if (card.look === 'classic') { x.strokeStyle = look.accent; x.lineWidth = 0.3 * u; x.strokeRect(box.x - 1.6 * u, box.y - 1.6 * u, box.w + 3.2 * u, box.h + 3.2 * u); }

  const gap = 2 * u;
  const slotW = photos.length === 2 ? (box.w - gap) / 2 : box.w;
  for (let i = 0; i < photos.length; i++) {
    const r = { x: box.x + i * (slotW + gap), y: box.y, w: slotW, h: box.h };
    const id = photos[i];
    x.save(); x.beginPath(); x.roundRect(r.x, r.y, r.w, r.h, 0.6 * u); x.clip();
    if (id == null) { x.restore(); continue; }
    const img = await load(photoSrc(card.effects, id));
    const a = card.adjust;
    const scale = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight) * a.zoom;
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    const dx = r.x + (r.w - dw) / 2 + (a.x / 100) * dw, dy = r.y + (r.h - dh) / 2 + (a.y / 100) * dh;
    x.filter = `brightness(${a.light}) saturate(${1 + a.warmth * 0.12}) sepia(${a.warmth * 0.22})${moodFilter(a.mood)}`;
    x.drawImage(img, dx, dy, dw, dh);
    x.filter = 'none';
    if (a.glow) {
      const g = x.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, 'rgba(190,214,255,0.32)'); g.addColorStop(0.6, 'rgba(190,214,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0.12)');
      x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h);
      x.fillStyle = 'rgba(255,255,255,0.85)';
      for (let yy = r.y; yy < r.y + r.h; yy += 9 * u) for (let xx = r.x; xx < r.x + r.w; xx += 9 * u) { x.beginPath(); x.arc(xx + 1.8 * u, yy + 2.7 * u, 0.35 * u, 0, 7); x.fill(); }
    }
    { const fx = fxSvg(a.mood, a.overlay); if (fx) drawCover(x, await svgImage(fx), r); }
    x.restore();
  }

  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = fontCss(font, size);
  if (card.place === 'over') {
    x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 2 * u;
    x.fillStyle = card.ink ?? '#fff';
    x.fillText(greeting, W / 2, box.y + box.h * 0.06 + size, W - 8 * u);
    x.shadowBlur = 0;
  }
  let ty = box.y + box.h + inset + 3 * u;
  if (card.place === 'below') { x.fillStyle = ink; x.fillText(greeting, W / 2, ty + size * 0.85, W - 8 * u); ty += size * 1.15; }
  if (card.signature) { x.font = `400 ${(3.1 * u) * SS}px Poppins`; x.fillStyle = ink; x.globalAlpha = 0.9; x.fillText(card.signature, W / 2, ty + 3.4 * u, W - 8 * u); x.globalAlpha = 1; }

  return await finish(undefined, c);
}

type Font = { family: string; weight: number; style?: 'italic'; upper?: boolean };
/** Her manual sizes for this render (set at the start of renderCardPng). */
let GS = 1, SS = 1;
const fontCss = (f: Font, px: number) => `${f.style ?? 'normal'} ${f.weight} ${px * GS}px ${f.family}`;

/** Split text into lines that fit a width, at word boundaries. */
function wrap(x: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > width && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}

/** Draws a photo into any clip shape, with the same adjustments as the screen. */
async function photoInto(x: CanvasRenderingContext2D, card: Card, id: number, r: Rect, clip: () => void, u: number) {
  x.save(); x.beginPath(); clip(); x.clip();
  const img = await load(photoSrc(card.effects, id));
  const a = card.adjust;
  const scale = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight) * a.zoom;
  const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
  x.filter = `brightness(${a.light}) saturate(${1 + a.warmth * 0.12}) sepia(${a.warmth * 0.22})${moodFilter(a.mood)}`;
  x.drawImage(img, r.x + (r.w - dw) / 2 + (a.x / 100) * dw, r.y + (r.h - dh) / 2 + (a.y / 100) * dh, dw, dh);
  x.filter = 'none';
  { const fx = fxSvg(a.mood, a.overlay); if (fx) drawCover(x, await svgImage(fx), r); }
  x.restore();
  void u;
}

/** The five creative directions' compositions. Mirrors card.css. */
async function drawDirection(x: CanvasRenderingContext2D, card: Card, layout: 'editorial' | 'collage' | 'graphic' | 'polaroid', photos: (number | null)[], greeting: string, font: Font, look: { accent: string; kicker?: string }, ink: string, u: number) {
  const ids = photos.filter((p): p is number => p != null);
  const k = { S: 0, M: 1, L: 2 }[card.size];
  const kicker = card.place === 'below' ? look.kicker : undefined;
  const spaced = (px: number) => { try { (x as unknown as { letterSpacing: string }).letterSpacing = `${px}px`; } catch { /* older browsers */ } };
  x.textBaseline = 'alphabetic';

  if (layout === 'editorial') {
    if (ids[0] != null) await photoInto(x, card, ids[0], { x: 0, y: 0, w: W * 0.58, h: H }, () => x.rect(0, 0, W * 0.58, H), u);
    const x0 = W * 0.58 + 5.5 * u, colW = W - 5 * u - x0;
    x.textAlign = 'left'; x.fillStyle = ink;
    if (kicker) { x.font = `600 ${1.7 * u}px Poppins`; spaced(0.22 * 1.7 * u); x.globalAlpha = 0.75; x.fillText(kicker.toUpperCase(), x0, 6 * u + 1.7 * u); x.globalAlpha = 1; spaced(0); }
    let bottom = H - 6 * u;
    if (card.signature) {
      x.font = `400 ${(2.2 * u) * SS}px Poppins`; spaced(0.08 * 2.2 * u); x.fillText(card.signature.toUpperCase(), x0, bottom, colW); spaced(0);
      x.fillRect(x0, bottom - 2.2 * u - 1.6 * u, colW, 0.25 * u);
      bottom -= 2.2 * u + 1.6 * u + 2.4 * u;
    }
    const size = [7.4, 8.8, 10.2][k] * u; x.font = fontCss(font, size);
    const lines = wrap(x, greeting, colW);
    lines.forEach((l, i) => x.fillText(l, x0, bottom - (lines.length - 1 - i) * size * 0.98, colW));
    return;
  }

  if (layout === 'collage') {
    const pad = 2.4 * u, gap = 1.4 * u;
    const cw = (W - 2 * pad - 3 * gap) / 4, ch = (H - 2 * pad - 2 * gap) / 3;
    const cell = (c0: number, r0: number, cs: number, rs: number): Rect => ({ x: pad + c0 * (cw + gap), y: pad + r0 * (ch + gap), w: cs * cw + (cs - 1) * gap, h: rs * ch + (rs - 1) * gap });
    const areas = [cell(0, 0, 2, 2), cell(2, 1, 1, 1), cell(3, 1, 1, 1), cell(0, 2, 1, 1), cell(1, 2, 1, 1), cell(2, 2, 2, 1)];
    for (let i = 0; i < Math.min(6, ids.length); i++) { const r = areas[i]; await photoInto(x, card, ids[i], r, () => x.roundRect(r.x, r.y, r.w, r.h, 0.8 * u), u); }
    const t = cell(2, 0, 2, 1);
    x.fillStyle = look.accent; x.beginPath(); x.roundRect(t.x, t.y, t.w, t.h, 0.8 * u); x.fill();
    const size = [4.8, 5.8, 6.8][k] * u, tx = t.x + 3.4 * u, tw = t.w - 6.8 * u;
    x.font = fontCss(font, size); const lines = wrap(x, greeting, tw);
    const block = (kicker ? 1.7 * u + u : 0) + lines.length * size + (card.signature ? 2.1 * u * 1.3 + u : 0);
    let y = t.y + (t.h - block) / 2;
    x.textAlign = 'left'; x.fillStyle = ink;
    if (kicker) { x.font = `600 ${1.7 * u}px Poppins`; spaced(0.22 * 1.7 * u); x.globalAlpha = 0.75; x.fillText(kicker.toUpperCase(), tx, y + 1.5 * u, tw); x.globalAlpha = 1; spaced(0); y += 1.7 * u + u; }
    x.font = fontCss(font, size); for (const l of lines) { x.fillText(l, tx, y + size * 0.82, tw); y += size; }
    if (card.signature) { x.font = `400 ${(2.1 * u) * SS}px Poppins`; x.globalAlpha = 0.9; x.fillText(card.signature, tx, y + u + 2.1 * u, tw); x.globalAlpha = 1; }
    return;
  }

  if (layout === 'graphic') {
    const d = 40 * u, rad = d / 2, cx = 6 * u + rad, cy = H / 2;
    x.fillStyle = look.accent; x.beginPath(); x.arc(cx + 1.6 * u, cy + 1.6 * u, rad + 1.4 * u, 0, 7); x.fill();
    x.fillStyle = ink; x.beginPath(); x.arc(cx, cy, rad + 1.4 * u, 0, 7); x.fill();
    if (ids[0] != null) await photoInto(x, card, ids[0], { x: cx - rad, y: cy - rad, w: d, h: d }, () => x.arc(cx, cy, rad, 0, 7), u);
    const x0 = 6 * u + d + 4 * u, colW = W - 6 * u - x0;
    const size = [5.2, 6, 6.8][k] * u; x.font = fontCss(font, size);
    const lines = wrap(x, greeting, colW);
    const sigH = card.signature ? 2.6 * u * 1.3 + 1.2 * u + 2 * u : 0;
    let y = cy - (lines.length * size * 0.95 + sigH) / 2;
    x.textAlign = 'left'; x.fillStyle = ink;
    for (const l of lines) { x.fillText(l, x0, y + size * 0.8, colW); y += size * 0.95; }
    if (card.signature) {
      x.font = `600 ${(2.6 * u) * SS}px Poppins`; const w = x.measureText(card.signature).width + 3.2 * u, h = 2.6 * u * 1.3 + 1.2 * u;
      y += 2 * u; x.fillStyle = look.accent; x.beginPath(); x.roundRect(x0, y, w, h, h / 2); x.fill();
      x.fillStyle = '#1c1c1c'; x.fillText(card.signature, x0 + 1.6 * u, y + h * 0.68);
    }
    return;
  }

  // polaroid
  const inner = { x: 6 * u, y: 6 * u, w: W - 12 * u, h: H - 12 * u };
  const pw = inner.w * 0.5, ph = inner.h * 0.78, px = inner.x, py = inner.y + (inner.h - ph) / 2;
  x.save(); x.translate(px + pw / 2, py + ph / 2); x.rotate((-3 * Math.PI) / 180); x.translate(-(px + pw / 2), -(py + ph / 2));
  x.shadowColor = 'rgba(60,40,20,0.22)'; x.shadowBlur = 2.6 * u; x.shadowOffsetY = 1.2 * u;
  x.fillStyle = '#fff'; x.fillRect(px, py, pw, ph); x.shadowColor = 'transparent';
  const pr = { x: px + 1.8 * u, y: py + 1.8 * u, w: pw - 3.6 * u, h: ph - 1.8 * u - 7 * u };
  if (ids[0] != null) await photoInto(x, card, ids[0], pr, () => x.rect(pr.x, pr.y, pr.w, pr.h), u);
  x.save(); x.translate(px + pw / 2, py); x.rotate((2 * Math.PI) / 180); x.fillStyle = 'rgba(236,222,190,0.82)'; x.fillRect(-7.5 * u, -2 * u, 15 * u, 4.2 * u); x.restore();
  x.restore();
  const x0 = px + pw + 5 * u, colW = inner.x + inner.w - x0;
  const size = [7.4, 8.6, 9.8][k] * u; x.font = fontCss(font, size);
  const lines = wrap(x, greeting, colW);
  const block = lines.length * size * 1.05 + (card.signature ? 2.4 * u + 4.2 * u * 1.2 : 0) + 2.4 * u + 0.25 * u;
  const cy = inner.y + inner.h / 2;
  x.save(); x.translate(x0 + colW / 2, cy); x.rotate((-2 * Math.PI) / 180); x.translate(-(x0 + colW / 2), -cy);
  let y = cy - block / 2; x.textAlign = 'left'; x.fillStyle = ink;
  for (const l of lines) { x.fillText(l, x0, y + size * 0.85, colW); y += size * 1.05; }
  if (card.signature) { y += 2.4 * u; x.font = `600 ${(4.2 * u) * SS}px 'Dancing Script'`; x.fillText(card.signature, x0, y + 4.2 * u * 0.9, colW); y += 4.2 * u * 1.2; }
  x.globalAlpha = 0.6; x.fillStyle = look.accent; x.beginPath(); x.roundRect(x0, y + 2.4 * u, 18 * u, 0.25 * u, 0.2 * u); x.fill(); x.globalAlpha = 1;
  x.restore();
}

/** The richer directions. Mirrors the .layout-arch/globe/painted/cinema rules in card.css. */
async function drawRich(x: CanvasRenderingContext2D, card: Card, layout: 'arch' | 'globe' | 'painted' | 'cinema' | 'postcard', photos: (number | null)[], greeting: string, font: Font, look: { accent: string; kicker?: string }, ink: string, frame: string, u: number) {
  const id = photos.find((p): p is number => p != null);
  const k = { S: 0, M: 1, L: 2 }[card.size];
  const text = (lines: string[], size: number, cx: number, y0: number, align: CanvasTextAlign, lh = 1.08) => { x.textAlign = align; let y = y0; for (const l of lines) { x.fillText(l, cx, y + size * 0.85); y += size * lh; } return y; };
  x.fillStyle = ink;
  if (layout === 'arch') {
    const r = { x: 26 * u, y: 10 * u, w: 48 * u, h: 44 * u };
    const shape = () => { const R = 24 * u; x.moveTo(r.x, r.y + r.h); x.lineTo(r.x, r.y + R); x.ellipse(r.x + r.w / 2, r.y + R, r.w / 2, R, 0, Math.PI, 0); x.lineTo(r.x + r.w, r.y + r.h); x.closePath(); };
    x.save(); x.beginPath(); shape(); x.lineWidth = 1.7 * u; x.strokeStyle = look.accent; x.stroke(); x.lineWidth = 1.2 * u; x.strokeStyle = '#fffaf1'; x.stroke(); x.restore();
    if (id != null) await photoInto(x, card, id, r, shape, u);
    const size = [6, 7.2, 8.4][k] * u; x.fillStyle = ink; x.font = fontCss(font, size);
    let y = text(wrap(x, greeting, 80 * u), size, W / 2, 58 * u, 'center');
    if (card.signature) { y += 1.2 * u; x.font = `400 ${(2.4 * u) * SS}px Poppins`; try { (x as unknown as { letterSpacing: string }).letterSpacing = `${0.14 * 2.4 * u}px`; } catch { /* */ } x.fillText(card.signature.toUpperCase(), W / 2, y + 2.4 * u); try { (x as unknown as { letterSpacing: string }).letterSpacing = '0px'; } catch { /* */ } }
    return;
  }
  if (layout === 'postcard') {
    const r = { x: 8.4 * u, y: 10.4 * u, w: 43.2 * u, h: 59.2 * u };
    if (id != null) await photoInto(x, card, id, r, () => x.rect(r.x, r.y, r.w, r.h), u);
    const size = [6.2, 7.4, 8.6][k] * u; x.font = fontCss(font, size); x.fillStyle = ink;
    let y = text(wrap(x, greeting, 33 * u), size, 61 * u, 22 * u, 'left', 1.05);
    if (card.signature) { x.font = `400 ${(2.6 * u) * SS}px Poppins`; x.fillText(card.signature, 61 * u, y + 1.6 * u + 2.6 * u); }
    return;
  }
  if (layout === 'globe') {
    const r = { x: 9.5 * u, y: 11.5 * u, w: 47 * u, h: 47 * u };
    if (id != null) await photoInto(x, card, id, r, () => x.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, Math.PI * 2), u);
    const size = [7, 8.4, 9.8][k] * u; x.font = fontCss(font, size); x.fillStyle = ink;
    const lines = wrap(x, greeting, 35 * u);
    const block = lines.length * size * 1.05 + (card.signature ? 2 * u + 2.6 * u * 1.3 : 0);
    let y = 12 * u + (44 * u - block) / 2;
    y = text(lines, size, 60 * u + 17.5 * u, y, 'center', 1.05);
    if (card.signature) { x.fillStyle = look.accent; x.font = `400 ${(2.6 * u) * SS}px Poppins`; x.fillText(card.signature, 77.5 * u, y + 2 * u + 2.6 * u); }
    return;
  }
  if (layout === 'painted') {
    const r = { x: 0, y: 0, w: W, h: 62 * u };
    if (id != null) {
      const off = document.createElement('canvas'); off.width = W; off.height = Math.round(r.h);
      const o = off.getContext('2d')!;
      const img = await load(photoSrc(card.effects, id));
      const a = card.adjust, sc = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight) * a.zoom;
      const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      o.drawImage(img, (r.w - dw) / 2 + (a.x / 100) * dw, (r.h - dh) / 2 + (a.y / 100) * dh, dw, dh);
      // Same soft edge as the CSS mask: fade to transparent outside the ellipse.
      o.globalCompositeOperation = 'destination-in';
      const g = o.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, '#000'); g.addColorStop(0.62, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      o.save(); o.translate(r.w / 2, r.h * 0.47); o.scale(r.w * 0.7 * 1.0, r.h * 0.68); o.fillStyle = g; o.fillRect(-2, -2, 4, 4); o.restore();
      x.drawImage(off, 0, 0);
    }
    const size = [5.6, 6.6, 7.6][k] * u; x.font = fontCss(font, size); x.fillStyle = ink;
    const lines = wrap(x, greeting, 86 * u);
    const block = lines.length * size * 1.1 + (card.signature ? 0.8 * u + 2.4 * u * 1.3 : 0);
    let y = 62 * u + (18 * u - 3 * u - block) / 2;
    y = text(lines, size, W / 2, y, 'center', 1.1);
    if (card.signature) { x.font = `400 ${(2.4 * u) * SS}px Poppins`; x.globalAlpha = 0.9; x.fillText(card.signature, W / 2, y + 0.8 * u + 2.4 * u); x.globalAlpha = 1; }
    void frame;
    return;
  }
  // cinema
  if (id != null) await photoInto(x, card, id, { x: 0, y: 0, w: W, h: H }, () => x.rect(0, 0, W, H), u);
  const g = x.createLinearGradient(0, H * 0.48, 0, H); g.addColorStop(0, 'rgba(18,10,6,0)'); g.addColorStop(1, 'rgba(18,10,6,0.74)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const size = [6.6, 8, 9.4][k] * u; x.font = fontCss(font, size);
  const lines = wrap(x, greeting, 62 * u);
  const sig = card.signature ? 1.2 * u + 2.6 * u * 1.3 : 0;
  let y = H - 5.5 * u - sig - lines.length * size * 1.08;
  x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 2 * u; x.fillStyle = ink;
  y = text(lines, size, 6 * u, y, 'left');
  if (card.signature) { x.font = `400 ${(2.6 * u) * SS}px Poppins`; x.fillText(card.signature, 6 * u, y + 1.2 * u + 2.6 * u); }
  x.shadowColor = 'transparent'; x.shadowBlur = 0;
}

/** Paper: a fine grain and a faint edge tone, as on the card in the app, so the file looks printed too. */
function paper(c: HTMLCanvasElement) {
  const x = c.getContext('2d')!;
  const n = document.createElement('canvas'); n.width = n.height = 256;
  const nx = n.getContext('2d')!, d = nx.createImageData(256, 256);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < d.data.length; i += 4) { const v = 110 + rnd() * 145; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  nx.putImageData(d, 0, 0);
  x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.07; x.fillStyle = x.createPattern(n, 'repeat')!; x.fillRect(0, 0, c.width, c.height); x.restore();
  const g = x.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.45, c.width / 2, c.height / 2, c.width * 0.75);
  g.addColorStop(0, 'rgba(80,60,40,0)'); g.addColorStop(1, 'rgba(80,60,40,0.08)');
  x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.restore();
}
let FRAME_IMG: string | null = null;
let NOTE: { text: string; ink: string } | null = null;
const finish = async (_: unknown, c: HTMLCanvasElement) => {
  if (FRAME_IMG) c.getContext('2d')!.drawImage(await load(FRAME_IMG), 0, 0, W, H);
  if (NOTE) {
    // Her note, handwritten on a paper tag at the bottom of the card (same place as on screen).
    const x = c.getContext('2d')!, u = W / 100, fs = 3.4 * u;
    x.font = `600 ${fs}px 'Dancing Script'`;
    const tw = Math.min(x.measureText(NOTE.text).width, W - 16 * u), pw = tw + 4 * u, ph = fs * 1.6;
    const px = (W - pw) / 2, py = H - 2.4 * u - ph;
    x.save(); x.fillStyle = 'rgba(255,253,248,0.94)'; x.shadowColor = 'rgba(0,0,0,0.18)'; x.shadowBlur = u; x.shadowOffsetY = 0.3 * u;
    x.beginPath(); x.roundRect(px, py, pw, ph, 0.8 * u); x.fill(); x.restore();
    x.fillStyle = NOTE.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(NOTE.text, W / 2, py + ph / 2, W - 16 * u);
  }
  paper(c); return new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
};

type Rect = { x: number; y: number; w: number; h: number };
async function drawPhoto(x: CanvasRenderingContext2D, card: Card, id: number, r: Rect, radius: number, u: number) {
  x.save(); x.beginPath(); x.roundRect(r.x, r.y, r.w, r.h, radius); x.clip();
  const img = await load(photoSrc(card.effects, id));
  const a = card.adjust;
  const scale = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight) * a.zoom;
  const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
  x.filter = `brightness(${a.light}) saturate(${1 + a.warmth * 0.12}) sepia(${a.warmth * 0.22})${moodFilter(a.mood)}`;
  x.drawImage(img, r.x + (r.w - dw) / 2 + (a.x / 100) * dw, r.y + (r.h - dh) / 2 + (a.y / 100) * dh, dw, dh);
  x.filter = 'none';
  if (a.glow) {
    const g = x.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, 'rgba(190,214,255,0.32)'); g.addColorStop(0.6, 'rgba(190,214,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0.12)');
    x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h);
    x.fillStyle = 'rgba(255,255,255,0.85)';
    for (let yy = r.y; yy < r.y + r.h; yy += 9 * u) for (let xx = r.x; xx < r.x + r.w; xx += 9 * u) { x.beginPath(); x.arc(xx + 1.8 * u, yy + 2.7 * u, 0.35 * u, 0, 7); x.fill(); }
  }
  { const fx = fxSvg(a.mood, a.overlay); if (fx) drawCover(x, await svgImage(fx), r); }
  x.restore();
}

/** Full-photo and side-by-side compositions. */
async function drawAlt(x: CanvasRenderingContext2D, card: Card, layout: string, photos: (number | null)[], greeting: string, size: number, font: Font, look: { accent: string }, ink: string, frame: string, u: number) {
  const id = photos.find((p) => p != null) ?? null;
  x.textAlign = 'center';
  if (layout === 'full') {
    if (id != null) await drawPhoto(x, card, id, { x: 0, y: 0, w: W, h: H }, 0, u);
    const g = x.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = g; x.fillRect(0, H * 0.55, W, H * 0.45);
    const fg = card.ink ?? '#fff';
    x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 1.6 * u; x.fillStyle = fg;
    x.font = fontCss(font, size);
    if (card.place === 'over') x.fillText(greeting, W / 2, H * 0.06 + size, W - 8 * u);
    const sigY = H - 4 * u;
    if (card.signature) { x.font = `400 ${(3.1 * u) * SS}px Poppins`; x.fillText(card.signature, W / 2, sigY, W - 8 * u); }
    if (card.place === 'below') { x.font = fontCss(font, size); x.fillText(greeting, W / 2, sigY - (card.signature ? 5 * u : 0), W - 8 * u); }
    x.shadowBlur = 0;
    return;
  }
  // split
  const pad = 4.5 * u, top = card.look === 'cozy' ? 7 * u : pad;
  const inset = card.look === 'classic' ? 1.6 * u : 0;
  const pw = (W - pad * 2) * 0.56;
  const r = { x: pad + inset, y: top + inset, w: pw - inset * 2, h: H - top - pad - inset * 2 };
  if (card.look === 'classic') { x.strokeStyle = look.accent; x.lineWidth = 0.3 * u; x.strokeRect(r.x - 1.6 * u, r.y - 1.6 * u, r.w + 3.2 * u, r.h + 3.2 * u); }
  if (id != null) await drawPhoto(x, card, id, r, 0.6 * u, u);
  const cx = pad + pw + 4.5 * u + (W - pad - (pad + pw + 4.5 * u)) / 2;
  const colW = W - pad - (pad + pw + 4.5 * u);
  const s2 = size * 0.66; // matches the smaller split greeting in card.css
  x.fillStyle = ink; x.font = fontCss(font, s2);
  const words = greeting.split(' '); const lines: string[] = []; let line = '';
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > colW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  const blockH = lines.length * s2 * 1.1 + (card.signature ? 5 * u : 0);
  let y = H / 2 - blockH / 2 + s2 * 0.85;
  for (const l of lines) { x.fillText(l, cx, y, colW); y += s2 * 1.1; }
  if (card.signature) { x.font = `400 ${(3.1 * u) * SS}px Poppins`; x.globalAlpha = 0.9; x.fillText(card.signature, cx, y + 1.5 * u, colW); x.globalAlpha = 1; }
  void frame;
}

export async function downloadCard(card: Card, filename = 'holiday-card.png', version?: Version) {
  const blob = await renderCardPng(card, version);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
  Painted frame cards at the frame's own resolution (no resampling of the art):
  frame, then her photo clipped by the window mask, then the same text layout as on screen.
*/
async function renderFramePng(card: Card, version?: Version): Promise<Blob> {
  const look = LOOKS[card.look];
  const f = FRAMES[look.frame!];
  const N = f.size, u = N / 100;
  const font = FONTS[card.font];
  const greeting = version?.greeting ?? card.greeting;
  const t = frameText(card, f, greeting, version?.to);
  await Promise.all([
    document.fonts.load(frameFont(card.font, Math.round(t.greeting.size * u))),
    document.fonts.load(`italic 400 ${Math.round(3 * u)}px 'Playfair Display'`),
    document.fonts.load(`italic 500 ${Math.round(3 * u)}px 'Playfair Display'`),
  ]);
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const x = c.getContext('2d')!;
  x.drawImage(await load(f.src), 0, 0, N, N);

  const photos = version?.photo != null ? [version.photo, ...card.photos.slice(1)] : card.photos;
  const id = photos.find((p): p is number => p != null);
  if (id != null) {
    const w = frac(f, f.window), r = { x: w.l * N, y: w.t * N, w: w.w * N, h: w.h * N };
    const layer = document.createElement('canvas'); layer.width = N; layer.height = N;
    const lx = layer.getContext('2d')!;
    const img = await load(photoSrc(card.effects, id) ?? photoById(id).src);
    // object-fit: cover at the face-centered position, then her zoom and nudge (same as photoStyle on screen)
    const fp = focusFor(id, f), a = card.adjust;
    const sc = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight);
    const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    const dx = r.x + (r.w - dw) * fp.x / 100, dy = r.y + (r.h - dh) * fp.y / 100;
    lx.save();
    lx.beginPath(); lx.rect(r.x, r.y, r.w, r.h); lx.clip();
    lx.translate(r.x + r.w / 2, r.y + r.h / 2); lx.scale(a.zoom, a.zoom); lx.translate(a.x / 100 * r.w, a.y / 100 * r.h); lx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    lx.filter = `brightness(${a.light}) saturate(${1 + a.warmth * 0.12}) sepia(${a.warmth * 0.22})${moodFilter(a.mood)}`;
    lx.drawImage(img, dx, dy, dw, dh);
    lx.restore();
    lx.globalCompositeOperation = 'destination-in';
    lx.drawImage(await load(f.mask), 0, 0, N, N);
    x.drawImage(layer, 0, 0);
  }

  // Text: dedication, greeting, rule, signature, centered in the frame's text space.
  const b = t.box, cx = (b.l + b.w / 2) * N, gap = 1.5 * u;
  const gLine = t.greeting.size * u * 1.08;
  const parts: { h: number; draw: (y: number) => void }[] = [];
  if (t.dedication) { const s = t.dedication.size * u; parts.push({ h: s * 1.25, draw: (y) => { x.font = `italic 400 ${s}px 'Playfair Display'`; x.fillStyle = f.soft; x.fillText(t.dedication!.lines[0], cx, y + s); } }); }
  parts.push({ h: gLine * t.greeting.lines.length, draw: (y) => {
    x.font = frameFont(card.font, t.greeting.size * u); x.fillStyle = card.ink ?? f.ink;
    t.greeting.lines.forEach((l, i) => x.fillText(font.upper ? l.toUpperCase() : l, cx, y + gLine * i + t.greeting.size * u * 0.86));
  } });
  parts.push({ h: Math.max(1, 0.16 * u), draw: (y) => { x.fillStyle = f.rule; x.fillRect(cx - 5 * u, y, 10 * u, Math.max(1, 0.16 * u)); } });
  if (t.signature) { const s = t.signature.size * u; parts.push({ h: s * 1.3 * t.signature.lines.length, draw: (y) => { x.font = `italic 400 ${s}px 'Playfair Display'`; x.fillStyle = f.soft; t.signature!.lines.forEach((l, i) => x.fillText(l, cx, y + s * 1.3 * i + s)); } }); }
  const total = parts.reduce((n, p) => n + p.h, 0) + gap * (parts.length - 1);
  let y = (b.t + b.h / 2) * N - total / 2;
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  for (const p of parts) { p.draw(y); y += p.h + gap; }
  return new Promise((res) => c.toBlob((bl) => res(bl!), 'image/png'));
}
