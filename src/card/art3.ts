/*
  "Festive wreath" (December 31): closer to Ace's own results (reference
  screenshots 07 and 11). A dense garland of pine, holly, berries, pinecones,
  gold sprigs and warm lights around her full photo, and a cream ribbon
  banner with a satin bow for the greeting. Drawn as layered SVG with
  gradients and shadows (viewBox 1000 × 800), so screen, PNG and video match.
  It stays a separate layer: her photo is never painted over at the center,
  and the greeting stays live text on the banner.

  If photoreal frame images are added later (see EFFECTS-ASSETS.md), they
  replace this drawing as the frame layer.
*/
const f = (n: number) => n.toFixed(1);
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** Banner geometry, shared with .layout-wreath in card.css and the export. */
export const WREATH_BANNER = { x: 285, y: 628, w: 430, h: 104 };

function defs(r: () => number) {
  // Four pine branch tips, each a fan of needles in layered greens, pointing up from 0,0.
  const tip = (id: string) => {
    let s = `<g id="${id}">`;
    const n = 26;
    s += `<path d="M0 0 Q ${f((r() - 0.5) * 8)} -30 ${f((r() - 0.5) * 6)} -62" stroke="#3b2a1a" stroke-width="2.4" fill="none"/>`;
    for (let layer = 0; layer < 2; layer++) {
      const cols = layer ? ['#3f7350', '#4d8459', '#5d9466', '#2f6243'] : ['#14301f', '#1b3d29', '#224a31', '#183626'];
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const y0 = -t * 58;
        const side = i % 2 ? 1 : -1;
        const len = (layer ? 26 : 34) * (1 - t * 0.45) * (0.85 + r() * 0.3);
        const ang = (side * (32 + r() * 22) - 90) * Math.PI / 180;
        const ex = Math.cos(ang) * len, ey = y0 + Math.sin(ang) * len;
        const cx = ex * 0.5 + side * 3, cy = y0 + (ey - y0) * 0.5 - 4;
        s += `<path d="M${f(side * 1.2)} ${f(y0)} Q ${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}" stroke="${cols[i % 4]}" stroke-width="${layer ? 2.1 : 2.8}" stroke-linecap="round" fill="none"/>`;
        if (layer && r() < 0.35) s += `<path d="M${f(ex * 0.7)} ${f(y0 + (ey - y0) * 0.7)} L${f(ex)} ${f(ey)}" stroke="#a9c7a6" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round"/>`;
      }
    }
    for (let k = 0; k < 3; k++) s += `<path d="M0 ${f(-58 - k * 2)} l${f(-3 + k * 3)} -14" stroke="#5d9466" stroke-width="2" stroke-linecap="round"/>`;
    return s + '</g>';
  };
  return `<defs>
  <filter id="wsh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#0b130d" flood-opacity="0.55"/></filter>
  <filter id="wsh2" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-color="#1a0d05" flood-opacity="0.5"/></filter>
  <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
  <radialGradient id="berry" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#ff7a76"/><stop offset="0.35" stop-color="#d7232b"/><stop offset="0.8" stop-color="#8d0f16"/><stop offset="1" stop-color="#5a070c"/></radialGradient>
  <linearGradient id="holly" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f7a49"/><stop offset="0.55" stop-color="#1f4d2c"/><stop offset="1" stop-color="#11301b"/></linearGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b07a46"/><stop offset="0.5" stop-color="#7a4b25"/><stop offset="1" stop-color="#3a2210"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e7a8"/><stop offset="0.4" stop-color="#d4a94f"/><stop offset="0.65" stop-color="#9c6d24"/><stop offset="1" stop-color="#f0d083"/></linearGradient>
  <linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.6" stop-color="#f4e8cd"/><stop offset="1" stop-color="#e2cfa5"/></linearGradient>
  <linearGradient id="satin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2444a"/><stop offset="0.45" stop-color="#b3161f"/><stop offset="0.8" stop-color="#7d0c13"/><stop offset="1" stop-color="#a5141c"/></linearGradient>
  <radialGradient id="light" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.25" stop-color="#ffe7a3" stop-opacity="0.95"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>
  ${tip('pt0')}${tip('pt1')}${tip('pt2')}${tip('pt3')}
  <g id="hl"><path d="M0 0 C 6 -8 4 -14 12 -18 C 10 -24 16 -28 16 -36 C 22 -38 26 -44 24 -54 C 18 -50 12 -52 8 -46 C 4 -50 -2 -48 -4 -42 C -10 -42 -14 -36 -12 -30 C -18 -26 -16 -18 -10 -16 C -12 -8 -6 -4 0 0Z" fill="url(#holly)"/><path d="M0 -2 Q 8 -26 22 -50" stroke="#8fbf8a" stroke-opacity="0.55" stroke-width="1.6" fill="none"/></g>
  <g id="pc">${(() => { let s = '<ellipse cx="0" cy="-34" rx="22" ry="36" fill="#3a2210"/>'; for (let row = 0; row < 7; row++) { const y = -6 - row * 9.5, w = 20 * Math.sin(((row + 1) / 8) * Math.PI) + 4; const k = Math.max(2, Math.round(w / 6)); for (let j = 0; j < k; j++) { const x = -w + (j + 0.5) * ((2 * w) / k); s += `<path d="M${f(x - 6)} ${f(y)} Q ${f(x)} ${f(y + 9)} ${f(x + 6)} ${f(y)} Q ${f(x)} ${f(y - 5)} ${f(x - 6)} ${f(y)}Z" fill="url(#cone)" stroke="#2a170a" stroke-width="0.8"/><path d="M${f(x - 3)} ${f(y + 2.5)} Q ${f(x)} ${f(y + 5.5)} ${f(x + 3)} ${f(y + 2.5)}" stroke="#d8a56c" stroke-width="1" fill="none" opacity="0.8"/>`; } } return s; })()}</g>
  <g id="gs"><path d="M0 0 Q 4 -30 0 -64" stroke="url(#gold)" stroke-width="2" fill="none"/>${[0.2, 0.38, 0.56, 0.74, 0.9].map((t, i) => { const y = -64 * t, sd = i % 2 ? 1 : -1; return `<path d="M0 ${f(y)} q ${sd * 10} -4 ${sd * 16} -14 q ${-sd * 10} 2 ${-sd * 16} 14Z" fill="url(#gold)"/>`; }).join('')}</g>
  </defs>`;
}

function berries(x: number, y: number, n: number, r: () => number) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r(), d = i ? 12 + r() * 4 : 0, rr = 9.5 + r() * 3.5;
    const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d;
    s += `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(rr)}" fill="url(#berry)"/><ellipse cx="${f(bx - rr * 0.32)}" cy="${f(by - rr * 0.38)}" rx="${f(rr * 0.28)}" ry="${f(rr * 0.2)}" fill="#fff" opacity="0.75"/>`;
  }
  return s;
}

/** Points along the card's edge, inset, with the inward direction and how close to a corner they are. */
function edge(step: number) {
  const pts: { x: number; y: number; inward: number; corner: number }[] = [];
  const inset = 16, W = 1000, H = 800;
  const segs: [number, number, number, number, number][] = [[inset, inset, W - inset, inset, 90], [W - inset, inset, W - inset, H - inset, 180], [W - inset, H - inset, inset, H - inset, 270], [inset, H - inset, inset, inset, 0]];
  for (const [x0, y0, x1, y1, inward] of segs) {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / step);
    for (let i = 0; i < n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      const dc = Math.min(Math.hypot(x - inset, y - inset), Math.hypot(x - (W - inset), y - inset), Math.hypot(x - inset, y - (H - inset)), Math.hypot(x - (W - inset), y - (H - inset)));
      pts.push({ x, y, inward, corner: Math.max(0, 1 - dc / 230) });
    }
  }
  return pts;
}

export function wreathFront(_accent: string, bannerOnly = false) {
  const r = rnd(97);
  const B = WREATH_BANNER;
  const use = (id: string, x: number, y: number, deg: number, k: number, extra = '') => `<use href="#${id}" transform="translate(${f(x)} ${f(y)}) rotate(${f(deg)}) scale(${f(k)})"${extra}/>`;
  // Inward angle in SVG terms: a tip drawn pointing up (-y) rotated so it points into the card.
  const rot = (inward: number) => inward + 90;
  const bannerZone = (x: number, y: number) => y > 700 && x > B.x - 120 && x < B.x + B.w + 120;
  let back = '', front = '', holly = '', cones = '', bers = '', gold = '', lights = '';
  for (const p of edge(13)) {
    const k = 1.05 + p.corner * 0.9 + r() * 0.25;
    for (let j = 0; j < 2; j++) back += use(`pt${Math.floor(r() * 4)}`, p.x + (r() - 0.5) * 14, p.y + (r() - 0.5) * 14, rot(p.inward) + (r() - 0.5) * 80, k * 1.15);
    front += use(`pt${Math.floor(r() * 4)}`, p.x + (r() - 0.5) * 10, p.y + (r() - 0.5) * 10, rot(p.inward) + (r() - 0.5) * 60, k * 0.85);
  }
  for (const p of edge(46)) {
    const inX = Math.cos((p.inward * Math.PI) / 180), inY = Math.sin((p.inward * Math.PI) / 180);
    const reach = 34 + p.corner * 50;
    const hx = p.x + inX * reach * 0.8, hy = p.y + inY * reach * 0.8;
    if (r() < 0.75) holly += use('hl', hx, hy, rot(p.inward) + (r() - 0.5) * 100, 0.9 + p.corner * 0.5) + use('hl', hx, hy, rot(p.inward) + 140 + (r() - 0.5) * 60, 0.8 + p.corner * 0.4);
    if (r() < 0.42 && !bannerZone(hx, hy)) bers += berries(hx + (r() - 0.5) * 10, hy + (r() - 0.5) * 10, 3 + Math.floor(r() * 3), r);
    if (r() < 0.4) gold += use('gs', p.x + inX * reach * 0.5, p.y + inY * reach * 0.5, rot(p.inward) + (r() - 0.5) * 70, 0.9 + p.corner * 0.5);
    for (let j = 0; j < 1; j++) { if (r() < 0.35) continue; const lx = p.x + inX * (12 + r() * reach) + (r() - 0.5) * 30, ly = p.y + inY * (12 + r() * reach) + (r() - 0.5) * 30, lr = 8 + r() * 8; lights += `<circle cx="${f(lx)}" cy="${f(ly)}" r="${f(lr)}" fill="url(#light)" opacity="0.8"/><circle cx="${f(lx)}" cy="${f(ly)}" r="${f(1.8 + r() * 1.4)}" fill="#fffdf3"/>`; }
  }
  // Pinecones gather at the corners, two on the long edges.
  const conesAt: [number, number, number][] = [[70, 80, 140], [120, 54, 110], [930, 80, 220], [880, 52, 250], [70, 728, 40], [118, 752, 70], [930, 728, 320], [882, 752, 290], [500, 34, 180], [34, 400, 90], [966, 400, 270]];
  for (const [x, y, d] of conesAt) cones += use('pc', x, y, d, 1.3 + r() * 0.25, ' filter="url(#wsh2)"');
  const cornerBerries = [[95, 118], [905, 118], [95, 682], [905, 682], [165, 60], [835, 60]].map(([x, y]) => berries(x, y, 5, r)).join('');

  // The banner: a cream ribbon with forked tails, gold edges, and a satin bow under its center.
  const bx0 = B.x, bx1 = B.x + B.w, by0 = B.y, by1 = B.y + B.h, mid = (by0 + by1) / 2;
  const tails = `<path d="M${bx0 + 20} ${by0 + 22} L${bx0 - 70} ${by0 + 22} L${bx0 - 40} ${mid + 12} L${bx0 - 70} ${by1 + 4} L${bx0 + 20} ${by1 + 4}Z" fill="url(#cream)" stroke="url(#gold)" stroke-width="3"/>
    <path d="M${bx1 - 20} ${by0 + 22} L${bx1 + 70} ${by0 + 22} L${bx1 + 40} ${mid + 12} L${bx1 + 70} ${by1 + 4} L${bx1 - 20} ${by1 + 4}Z" fill="url(#cream)" stroke="url(#gold)" stroke-width="3"/>
    <path d="M${bx0 + 20} ${by1 + 4} L${bx0 + 2} ${by1 - 6} L${bx0 + 2} ${by0 + 22}Z M${bx1 - 20} ${by1 + 4} L${bx1 - 2} ${by1 - 6} L${bx1 - 2} ${by0 + 22}Z" fill="#b89a62"/>`;
  const body = `<path d="M${bx0} ${by0} Q ${(bx0 + bx1) / 2} ${by0 - 16} ${bx1} ${by0} L${bx1} ${by1 - 12} Q ${(bx0 + bx1) / 2} ${by1 - 28} ${bx0} ${by1 - 12}Z" fill="url(#cream)" stroke="url(#gold)" stroke-width="4"/>
    <path d="M${bx0 + 12} ${by0 + 9} Q ${(bx0 + bx1) / 2} ${by0 - 6} ${bx1 - 12} ${by0 + 9} L${bx1 - 12} ${by1 - 20} Q ${(bx0 + bx1) / 2} ${by1 - 35} ${bx0 + 12} ${by1 - 20}Z" fill="none" stroke="url(#gold)" stroke-width="1.4" opacity="0.8"/>`;
  const cx = 500, cy = by1 + 6;
  const bow = `<g filter="url(#wsh2)">
    <path d="M${cx} ${cy} C ${cx - 40} ${cy - 40}, ${cx - 96} ${cy - 30}, ${cx - 92} ${cy + 4} C ${cx - 88} ${cy + 30}, ${cx - 40} ${cy + 26}, ${cx} ${cy}Z" fill="url(#satin)"/>
    <path d="M${cx} ${cy} C ${cx + 40} ${cy - 40}, ${cx + 96} ${cy - 30}, ${cx + 92} ${cy + 4} C ${cx + 88} ${cy + 30}, ${cx + 40} ${cy + 26}, ${cx} ${cy}Z" fill="url(#satin)"/>
    <path d="M${cx - 6} ${cy + 6} L${cx - 40} ${cy + 60} L${cx - 22} ${cy + 56} L${cx - 14} ${cy + 72} L${cx + 4} ${cy + 10}Z" fill="url(#satin)"/>
    <path d="M${cx + 6} ${cy + 6} L${cx + 40} ${cy + 60} L${cx + 22} ${cy + 56} L${cx + 14} ${cy + 72} L${cx - 4} ${cy + 10}Z" fill="url(#satin)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="15" ry="13" fill="#9d121a"/>
    <path d="M${cx - 80} ${cy - 6} C ${cx - 60} ${cy - 22}, ${cx - 30} ${cy - 18}, ${cx - 10} ${cy - 4}" stroke="#ff9a9a" stroke-opacity="0.5" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M${cx + 80} ${cy - 6} C ${cx + 60} ${cy - 22}, ${cx + 30} ${cy - 18}, ${cx + 10} ${cy - 4}" stroke="#ff9a9a" stroke-opacity="0.4" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>`;
  // A garland swag under the banner, so it sits in the wreath rather than on the photo.
  let swag = '';
  for (let i = 0; i < 30; i++) { const t = i / 29, x = bx0 - 90 + t * (B.w + 180), y = by1 + 18 + Math.sin(t * Math.PI) * 10; swag += use(`pt${i % 4}`, x, y + 20, (r() - 0.5) * 120 + (t < 0.5 ? -30 : 30), 0.95); }

  if (bannerOnly) return `${defs(r)}<g filter="url(#wsh)">${tails}${body}</g>${bow}`;
  return `${defs(r)}
  <rect x="6" y="6" width="988" height="788" fill="none" stroke="#0e1a10" stroke-opacity="0.35" stroke-width="40" filter="url(#glow)"/>
  <rect x="74" y="74" width="852" height="652" rx="4" fill="none" stroke="url(#gold)" stroke-width="3.2" opacity="0.9"/>
  <g filter="url(#wsh)">${back}${swag}</g>
  <g>${holly}</g>
  <g filter="url(#wsh2)">${front}</g>
  <g filter="url(#wsh2)">${gold}</g>
  ${cones}
  <g filter="url(#wsh2)">${bers}${cornerBerries}</g>
  <g>${lights}</g>
  <g filter="url(#wsh)">${tails}${body}</g>
  ${bow}`;
}

/** Photoreal frame images, when added (EFFECTS-ASSETS.md): assets/frames/<look>.png|webp, 1000×800 ratio, a clear middle. They replace the drawn frame. */
const FRAMES = import.meta.glob('../assets/frames/wreath.{png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const frameArt = (look: string) => Object.entries(FRAMES).find(([k]) => k.split('/').pop()!.replace(/\.\w+$/, '') === look)?.[1];
