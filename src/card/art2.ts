/*
  Hand-drawn artwork for the richer "keep my photo" directions (proposed).
  Drawn as SVG (viewBox 1000 × 800), so the screen, the PNG export and the
  video are identical. Painterly edges come from SVG turbulence on the
  artwork only; her photo is never filtered.

  - ribbon: ivory paper, a scalloped border and painted winter sprigs.
    ribbonFront: a painted bow at the top of the arched photo, sprigs at its base.
  - globe: a winter night. globeFront: the glass, drifting snow at the rim
    and a wooden base, drawn over the photo's edge, never over faces.
  Geometry here mirrors .layout-arch and .layout-globe in card.css.
*/
const f = (n: number) => n.toFixed(1);
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

const PAINT = `<filter id="paint" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="0.6"/></filter>`;
const PAPER = `<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.33  0 0 0 0 0.22  0 0 0 0.07 0"/></filter>`;

/** A watercolor leaf: a soft lens shape with a darker edge and a vein. */
function leaf(x: number, y: number, deg: number, len: number, w: number, fill: string) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(deg)})"><path d="M0 0 C ${f(w)} ${f(-len * 0.3)} ${f(w * 0.7)} ${f(-len * 0.8)} 0 ${f(-len)} C ${f(-w * 0.7)} ${f(-len * 0.8)} ${f(-w)} ${f(-len * 0.3)} 0 0Z" fill="${fill}" opacity="0.88"/><path d="M0 0 C ${f(w)} ${f(-len * 0.3)} ${f(w * 0.7)} ${f(-len * 0.8)} 0 ${f(-len)}" fill="none" stroke="#1f3a2c" stroke-opacity="0.25" stroke-width="1.4"/><path d="M0 -4 L0 ${f(-len * 0.9)}" stroke="#f6efe4" stroke-opacity="0.35" stroke-width="1.2"/></g>`;
}
/** A painted sprig: a curved stem with alternating leaves, eucalyptus rounds or pine needles, and berries. */
function sprig(x: number, y: number, deg: number, len: number, kind: 'olive' | 'eucalyptus' | 'pine', r: () => number, berries = true) {
  const a = (deg * Math.PI) / 180;
  const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
  const bend = 0.18 * len, cx = (x + ex) / 2 - Math.sin(a) * bend, cy = (y + ey) / 2 + Math.cos(a) * bend;
  let s = `<path d="M${f(x)} ${f(y)} Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}" stroke="#5b4630" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>`;
  const greens = kind === 'pine' ? ['#2f5a45', '#3d6b52', '#284d3b'] : kind === 'eucalyptus' ? ['#8aa596', '#7b998a', '#9bb3a5'] : ['#5e7f5c', '#6f8f63', '#4f7050'];
  const n = kind === 'pine' ? 16 : 9;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex;
    const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey;
    const side = i % 2 ? 1 : -1;
    const g = greens[i % 3];
    if (kind === 'eucalyptus') s += `<circle cx="${f(px + side * 14)}" cy="${f(py)}" r="${f(15 - t * 6 + r() * 3)}" fill="${g}" opacity="0.85"/><circle cx="${f(px + side * 14)}" cy="${f(py)}" r="${f(15 - t * 6)}" fill="none" stroke="#1f3a2c" stroke-opacity="0.18" stroke-width="1.2"/>`;
    else if (kind === 'pine') { for (const sd of [-1, 1]) s += `<path d="M${f(px)} ${f(py)} l${f(Math.cos(a + sd * 0.9) * (30 - t * 14))} ${f(Math.sin(a + sd * 0.9) * (30 - t * 14))}" stroke="${g}" stroke-width="3.4" stroke-linecap="round" opacity="0.9"/>`; }
    else s += leaf(px, py, deg + 90 + side * (55 + r() * 15) - 90, 46 - t * 16, 13, g);
  }
  if (berries) {
    const bx = ex + Math.cos(a) * 6, by = ey + Math.sin(a) * 6;
    [[0, 0], [15, 8], [4, 18], [-12, 10]].forEach(([dx, dy]) => { s += `<circle cx="${f(bx + dx)}" cy="${f(by + dy)}" r="9.5" fill="#b3262d"/><circle cx="${f(bx + dx - 3)}" cy="${f(by + dy - 3)}" r="2.6" fill="#fff" opacity="0.55"/>`; });
  }
  return s;
}
/** Scalloped border around a rectangle. */
function scallops(x0: number, y0: number, x1: number, y1: number, rad: number) {
  const nx = Math.round((x1 - x0) / (rad * 2)), ny = Math.round((y1 - y0) / (rad * 2));
  const sx = (x1 - x0) / nx, sy = (y1 - y0) / ny;
  let d = `M${x0} ${y0}`;
  for (let i = 0; i < nx; i++) d += ` a${f(sx / 2)} ${f(rad)} 0 0 1 ${f(sx)} 0`;
  for (let i = 0; i < ny; i++) d += ` a${f(rad)} ${f(sy / 2)} 0 0 1 0 ${f(sy)}`;
  for (let i = 0; i < nx; i++) d += ` a${f(sx / 2)} ${f(rad)} 0 0 1 ${f(-sx)} 0`;
  for (let i = 0; i < ny; i++) d += ` a${f(rad)} ${f(sy / 2)} 0 0 1 0 ${f(-sy)}`;
  return d + 'Z';
}

export function ribbonBack(accent: string) {
  const r = rnd(23);
  return `<defs>${PAINT}${PAPER}</defs><rect width="1000" height="800" filter="url(#paper)"/>
  <path d="${scallops(40, 40, 960, 760, 13)}" fill="none" stroke="${accent}" stroke-width="2.6" opacity="0.75"/>
  <rect x="62" y="62" width="876" height="676" rx="6" fill="none" stroke="${accent}" stroke-width="1.1" opacity="0.4" stroke-dasharray="2 6"/>
  <g filter="url(#paint)">
    ${sprig(120, 140, -40, 150, 'eucalyptus', r, false)}${sprig(110, 170, 10, 140, 'olive', r)}
    ${sprig(880, 140, -140, 150, 'eucalyptus', r, false)}${sprig(890, 170, 170, 140, 'olive', r)}
    ${sprig(140, 690, -20, 120, 'pine', r, false)}${sprig(860, 690, -160, 120, 'pine', r, false)}
  </g>`;
}

export function ribbonFront(accent: string) {
  const r = rnd(41);
  // The bow sits on the arch's top (x 500, y 100). Loops reach sideways; tails stay in the arch's top margin.
  const bow = `<defs><linearGradient id="rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d23c41"/><stop offset="0.55" stop-color="${accent}"/><stop offset="1" stop-color="#7f171d"/></linearGradient></defs>
  <g filter="url(#paint2)">
    <path d="M500 104 C 450 50, 372 44, 362 86 C 354 122, 420 132, 500 110Z" fill="url(#rb)"/>
    <path d="M500 104 C 550 50, 628 44, 638 86 C 646 122, 580 132, 500 110Z" fill="url(#rb)"/>
    <path d="M492 112 C 470 140, 452 168, 430 196 L 452 202 C 470 176, 488 150, 500 120Z" fill="url(#rb)"/>
    <path d="M508 112 C 530 140, 548 168, 572 196 L 548 204 C 532 178, 514 150, 500 120Z" fill="url(#rb)"/>
    <ellipse cx="500" cy="108" rx="20" ry="17" fill="#9c2026"/>
    <path d="M378 82 C 410 66, 450 74, 488 100" stroke="#fff" stroke-opacity="0.28" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M622 82 C 590 66, 550 74, 512 100" stroke="#fff" stroke-opacity="0.22" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>`;
  return `<defs><filter id="paint2" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4"/></filter>${PAINT}</defs>${bow}
  <g filter="url(#paint)">${sprig(250, 548, -150, 110, 'olive', r)}${sprig(268, 556, 175, 90, 'pine', r, false)}${sprig(750, 548, -30, 110, 'olive', r)}${sprig(732, 556, 5, 90, 'pine', r, false)}</g>`;
}

export function globeBack(accent: string) {
  const r = rnd(7);
  let stars = '';
  for (let i = 0; i < 70; i++) stars += `<circle cx="${f(r() * 1000)}" cy="${f(r() * 520)}" r="${f(0.8 + r() * 1.8)}" fill="#fff" opacity="${f(0.25 + r() * 0.55)}"/>`;
  let bokeh = '';
  for (let i = 0; i < 9; i++) bokeh += `<circle cx="${f(620 + r() * 380)}" cy="${f(520 + r() * 260)}" r="${f(14 + r() * 26)}" fill="${accent}" opacity="${f(0.12 + r() * 0.16)}"/>`;
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1830"/><stop offset="0.7" stop-color="#1d3157"/><stop offset="1" stop-color="#263c63"/></linearGradient><filter id="blur"><feGaussianBlur stdDeviation="6"/></filter></defs>
  <rect width="1000" height="800" fill="url(#sky)"/>${stars}<g filter="url(#blur)">${bokeh}</g>
  <path d="M0 690 C 180 650, 360 700, 560 672 S 880 640, 1000 668 L1000 800 L0 800Z" fill="#dfe8f4" opacity="0.92"/>
  <path d="M0 720 C 220 700, 420 742, 640 716 S 900 700, 1000 712 L1000 800 L0 800Z" fill="#f4f8fc"/>`;
}

export function globeFront(accent: string) {
  const r = rnd(13);
  const cx = 330, cy = 350, R = 235;
  let flakes = '';
  for (let i = 0; i < 46; i++) {
    // Snow drifts near the glass, away from the middle where faces are.
    const ang = r() * Math.PI * 2, d = R * (0.74 + r() * 0.24);
    flakes += `<circle cx="${f(cx + Math.cos(ang) * d)}" cy="${f(cy + Math.sin(ang) * d)}" r="${f(1.8 + r() * 3.4)}" fill="#fff" opacity="${f(0.6 + r() * 0.4)}"/>`;
  }
  return `<defs>
    <radialGradient id="glass" cx="0.42" cy="0.38" r="0.62"><stop offset="0.72" stop-color="#fff" stop-opacity="0"/><stop offset="0.93" stop-color="#dbe8ff" stop-opacity="0.2"/><stop offset="1" stop-color="#fff" stop-opacity="0.5"/></radialGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6634"/><stop offset="0.5" stop-color="#7a4b24"/><stop offset="1" stop-color="#4f2f16"/></linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a7803f"/><stop offset="0.5" stop-color="${accent}"/><stop offset="1" stop-color="#a7803f"/></linearGradient>
    <clipPath id="inside"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
    <filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>
  <g clip-path="url(#inside)">${flakes}<ellipse cx="${cx}" cy="${cy + R - 6}" rx="${R}" ry="46" fill="#f4f8fc" filter="url(#soft)"/></g>
  <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#glass)" stroke="#fff" stroke-opacity="0.55" stroke-width="3"/>
  <path d="M${cx - 170} ${cy - 90} A ${R - 30} ${R - 30} 0 0 1 ${cx - 40} ${cy - 196}" stroke="#fff" stroke-opacity="0.55" stroke-width="16" fill="none" stroke-linecap="round" filter="url(#soft)"/>
  <circle cx="${cx + 150}" cy="${cy - 140}" r="9" fill="#fff" opacity="0.5" filter="url(#soft)"/>
  <ellipse cx="${cx}" cy="${cy + R - 12}" rx="168" ry="26" fill="url(#gold)"/>
  <path d="M${cx - 168} ${cy + R - 12} L ${cx - 196} ${cy + R + 92} Q ${cx} ${cy + R + 118} ${cx + 196} ${cy + R + 92} L ${cx + 168} ${cy + R - 12} Q ${cx} ${cy + R + 14} ${cx - 168} ${cy + R - 12}Z" fill="url(#wood)"/>
  <path d="M${cx - 186} ${cy + R + 56} Q ${cx} ${cy + R + 82} ${cx + 186} ${cy + R + 56}" stroke="url(#gold)" stroke-width="7" fill="none"/>
  <path d="M${cx - 176} ${cy + R + 16} Q ${cx} ${cy + R + 40} ${cx + 176} ${cy + R + 16}" stroke="#fff" stroke-opacity="0.18" stroke-width="3" fill="none"/>`;
}

/* ---------- Vintage postcard ----------
   Aged paper with an airmail border, the photo as a large perforated stamp
   (left), message lines on the right, and a round postmark over the stamp's
   corner. Geometry mirrors .layout-postcard in card.css: the photo sits at
   x 84–516, y 104–696. The photo itself only gets the existing "film" light
   and color mood. */
export function postcardBack(accent: string) {
  const r = rnd(29);
  let s = `<defs>${PAPER}<pattern id="air" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="56" height="56" fill="#f4ead3"/><rect width="18" height="56" fill="#b23a2e"/><rect x="28" width="18" height="56" fill="#2c4a7a"/></pattern>
  <radialGradient id="age" cx="50%" cy="50%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#6b4a1f" stop-opacity="0.22"/></radialGradient></defs>`;
  s += `<rect width="1000" height="800" fill="url(#air)"/><rect x="22" y="22" width="956" height="756" fill="#efe4cc"/>`;
  s += `<rect width="1000" height="800" filter="url(#paper)"/><rect width="1000" height="800" fill="url(#age)"/>`;
  // the stamp: cream paper with perforated edges
  s += `<rect x="60" y="80" width="480" height="640" fill="#fbf7ee"/>`;
  for (let x = 60; x <= 540; x += 24) s += `<circle cx="${x}" cy="80" r="8.5" fill="#efe4cc"/><circle cx="${x}" cy="720" r="8.5" fill="#efe4cc"/>`;
  for (let y = 80; y <= 720; y += 24) s += `<circle cx="60" cy="${y}" r="8.5" fill="#efe4cc"/><circle cx="540" cy="${y}" r="8.5" fill="#efe4cc"/>`;
  // divider and address lines on the right
  s += `<path d="M585 130 V 690" stroke="#8b6b45" stroke-opacity="0.35" stroke-width="2"/>`;
  [560, 612, 664].forEach((y) => { s += `<path d="M620 ${y} H 930" stroke="#8b6b45" stroke-opacity="0.38" stroke-width="2" stroke-dasharray="${f(3 + r() * 2)} 0"/>`; });
  // a small printed stamp, top right
  s += `<g transform="translate(842 70)"><rect width="96" height="116" fill="#fbf7ee" stroke="#c9b48c" stroke-width="2"/><rect x="10" y="10" width="76" height="80" fill="${accent}" opacity="0.85"/>`;
  s += `<path d="M48 22 L66 52 H56 L72 78 H24 L40 52 H30 Z" fill="#2f5a45"/><circle cx="48" cy="20" r="4" fill="#e9c27a"/><text x="48" y="106" font-family="Georgia, serif" font-size="11" text-anchor="middle" fill="#6b4a1f" letter-spacing="1">AIR MAIL</text></g>`;
  return s;
}

export function postcardFront(accent: string) {
  const ink = '#2c3e66';
  let s = `<g transform="translate(520 118) rotate(-14)" opacity="0.78" fill="none" stroke="${ink}">`;
  s += `<circle r="64" stroke-width="4"/><circle r="48" stroke-width="2"/>`;
  s += `<path id="pmk" d="M -56 0 A 56 56 0 1 1 56 0" stroke="none"/>`;
  s += `<text font-family="Georgia, serif" font-size="15" font-weight="700" letter-spacing="2.5" fill="${ink}" stroke="none"><textPath href="#pmk" startOffset="50%" text-anchor="middle">SEASON’S GREETINGS</textPath></text>`;
  s += `<text y="8" font-family="Georgia, serif" font-size="22" text-anchor="middle" fill="${ink}" stroke="none">✶</text>`;
  for (let i = 0; i < 4; i++) s += `<path d="M 72 ${-24 + i * 16} q 20 -10 40 0 t 40 0 t 40 0" stroke-width="3.5"/>`;
  s += `</g>`;
  void accent;
  return s;
}
