import { FRAMES, fits } from '../card/frames';
import { LOOKS } from './looks';
/*
  Creative directions (proposed). A direction is a whole idea for the card:
  composition, type, photo treatment and the story it tells, not just a color
  or a frame. Five main directions, plus more in the gallery.

  Ace recommends three, chosen from the photos she actually shared. Every
  reason must be true of the photo it names (CLAUDE.md). Nothing is
  preselected, and she can let Ace choose.
*/
import type { FontId, LookId } from './looks';
import type { Card } from '../state/session';
import type { MoodId } from '../card/art';
import { effectKey, variants, type EffectId, type Level } from './effects';

export type LayoutId = 'wreath' | 'framed' | 'full' | 'split' | 'editorial' | 'collage' | 'graphic' | 'polaroid' | 'arch' | 'globe' | 'painted' | 'cinema' | 'postcard';
export type Family = 'stationery' | 'art' | 'scenes' | 'story';
export const FAMILY_NAME: Record<Family, string> = { stationery: 'Stationery and graphic design', art: 'Artistic portraits', scenes: 'Holiday scenes', story: 'Stories from your year' };
export type Direction = {
  id: string; name: string; look: LookId; layout: LayoutId; place: 'below' | 'over';
  story?: string;            // one line on what the direction says
  mood?: MoodId | null;      // photo treatment that belongs to the direction (light and color only)
  photos?: number;           // how many photos the composition uses
  fonts?: FontId[];          // greeting fonts that suit the direction (first is its own)
  level?: Level;             // keep (default), reimagine or art
  effect?: EffectId;         // a generated version of her photo; only offered when that image exists
  family?: Family;
};

/** The five main directions. Genuinely different compositions. */
export const DIRECTIONS: Direction[] = [
  { id: 'ribbon', name: 'Hand-painted ribbon', look: 'ribbon', layout: 'arch', place: 'below', fonts: ['italic', 'script', 'serif'], family: 'stationery', story: 'Your photo in a painted arch under a red satin bow, with pine and berries.' },
  { id: 'vintage', name: 'Vintage postcard', look: 'postcard', layout: 'postcard', place: 'below', mood: 'film', fonts: ['script', 'italic', 'serif'], family: 'stationery', story: 'An airmail postcard: your photo held by gold photo corners, a stamp and a postmark.' },
  { id: 'watercolor', name: 'Watercolor portrait', look: 'painted', layout: 'painted', place: 'below', fonts: ['italic', 'serif', 'script'], level: 'art', effect: 'illustration', family: 'art', story: 'The four of you, painted in watercolor.' },
  { id: 'storybook', name: 'Storybook illustration', look: 'painted', layout: 'painted', place: 'below', fonts: ['serif', 'italic', 'script'], level: 'art', effect: 'storybook', family: 'art', story: 'A hand-painted storybook scene of your family.' },
  { id: 'winter', name: 'Winter wonderland', look: 'scene', layout: 'cinema', place: 'below', fonts: ['serif', 'script', 'italic'], level: 'reimagine', effect: 'winter', family: 'scenes', story: 'Your photo, reimagined in a snowy forest.' },
  { id: 'cabin', name: 'Cozy cabin', look: 'scene', layout: 'cinema', place: 'below', fonts: ['serif', 'script', 'italic'], level: 'reimagine', effect: 'cozy', family: 'scenes', story: 'Your photo, reimagined by the fire in a cozy cabin.' },
  { id: 'studio', name: 'Festive studio portrait', look: 'scene', layout: 'cinema', place: 'below', fonts: ['serif', 'italic'], level: 'reimagine', effect: 'portrait', family: 'scenes', story: 'A warm studio portrait, with velvet and soft light.' },
  { id: 'globe', name: 'Snow globe', look: 'globe', layout: 'globe', place: 'below', fonts: ['script', 'serif', 'italic'], family: 'scenes', story: 'Your photo inside a glass snow globe.' },
  { id: 'editorial', name: 'Modern editorial', look: 'editorial', layout: 'editorial', place: 'below', mood: 'mono', family: 'stationery', fonts: ['italic', 'serif', 'sans'], story: 'A magazine feature: one strong photo in black and white, big italic type.' },
  { id: 'traditional', name: 'Festive wreath', look: 'wreath', layout: 'wreath', place: 'below', family: 'stationery', fonts: ['script', 'serif', 'italic'], story: 'Your whole photo in a full pine-and-berry wreath, with a gold script greeting on a ribbon banner.' },
  { id: 'collage', name: 'Year in review', look: 'yearbook', layout: 'collage', place: 'below', photos: 6, family: 'story', fonts: ['serif', 'italic', 'sans'], story: 'Your year in six moments, with a title tile.' },
  { id: 'graphic', name: 'Playful graphic', look: 'graphic', layout: 'graphic', place: 'below', family: 'stationery', fonts: ['bold', 'sans'], story: 'Bold color, a round crop and loud, happy type.' },
  { id: 'handwritten', name: 'Elegant handwritten', look: 'handwritten', layout: 'polaroid', place: 'below', mood: 'film', family: 'story', fonts: ['script', 'italic', 'serif'], story: 'A snapshot taped to paper, with a handwritten note.' },
];

/** More in the gallery: the earlier looks and illustrations. */
export const MORE_DIRECTIONS: Direction[] = [
  { id: 'santa', name: 'Vintage Santa', look: 'santa', layout: 'framed', place: 'below', fonts: ['script', 'italic', 'serif'], family: 'stationery', story: 'Your photo in a gold circle, with pine, berries and a watercolor Santa holding a gift.' },
  { id: 'classic', name: 'Classic garland', look: 'classic', layout: 'framed', place: 'below', fonts: ['script', 'italic', 'serif'], family: 'stationery', story: 'Your photo in a gold circle, with pine, holly and a red bow.' },
  { id: 'full', name: 'Full photo', look: 'modern', layout: 'full', place: 'below' },
  { id: 'cozy', name: 'Cozy, side by side', look: 'cozy', layout: 'split', place: 'below' },
  { id: 'snowy', name: 'Winter landscape', look: 'snowy', layout: 'framed', place: 'below', fonts: ['italic', 'script', 'serif'], family: 'scenes', story: 'Your photo in a gold arch, over a snowy valley with a cabin and string lights.' },
  { id: 'village', name: 'Snowy village at night', look: 'village', layout: 'framed', place: 'below', fonts: ['script', 'italic', 'serif'], family: 'scenes', story: 'Your photo in a gold arch, under the stars above a lit village.' },
  { id: 'ornaments', name: 'Ornaments', look: 'ornaments', layout: 'framed', place: 'below' },
  { id: 'botanical', name: 'Watercolor foliage', look: 'botanical', layout: 'framed', place: 'below', fonts: ['italic', 'script', 'serif'], family: 'stationery', story: 'Your photo in a gold circle, with watercolor leaves, berries and a red bow.' },
];
/** Kept only for cards brought in before this change. */
export const ORIGINAL_DIRECTION: Direction = { id: 'original', name: 'Close to your Canva card', look: 'foldline', layout: 'framed', place: 'below' };

export const ALL_DIRECTIONS = [...DIRECTIONS, ...MORE_DIRECTIONS];
export const directionById = (id: string) => [...ALL_DIRECTIONS, ORIGINAL_DIRECTION].find((d) => d.id === id)!;
/** The direction a card is in, and the fonts that suit it. */
export const directionOfCard = (c: Card) => {
  const first = c.photos.find((p) => p != null);
  const fx = first != null ? c.effects?.[first]?.split('-')[1] : undefined;
  const all = [...ALL_DIRECTIONS, ORIGINAL_DIRECTION].filter((d) => d.look === c.look && d.layout === (c.layout ?? 'framed'));
  return all.find((d) => d.effect && d.effect === fx) ?? all.find((d) => !d.effect) ?? all[0];
};
/** Whether a direction can be made from these photos: generated ones need their image. */
export const photoFor = (d: Direction, available: number[], prefer?: number | null) => {
  if (!d.effect) return prefer ?? available[0];
  const ok = available.filter((p) => variants(p, d.effect!).length);
  return prefer != null && ok.includes(prefer) ? prefer : ok[0];
};
export const usable = (d: Direction, available: number[]) => (d.layout !== 'collage' || available.length >= 6) && photoFor(d, available) != null;
export const effectsOf = (d: Direction, photo: number | null | undefined) => (d.effect && photo != null && variants(photo, d.effect).length ? { [photo]: effectKey(photo, d.effect, 1) } : undefined);
export const fontsFor = (c: Card): FontId[] => directionOfCard(c)?.fonts ?? ['script', 'serif', 'sans'];
export const directionOf = (look: LookId, layout: LayoutId) => [...ALL_DIRECTIONS, ORIGINAL_DIRECTION].find((d) => d.look === look && d.layout === layout);

/* ---------- Contextual recommendations ---------- */

/** Which photos suit each direction, and why. Each reason is true of that photo. */
const FIT: Record<string, [number, string][]> = {
  traditional: [
    [38, 'String lights and a sparkler, in a festive wreath.'],
    [46, 'Snow and hats, in a pine-and-berry wreath.'],
    [39, 'Baking together, in a festive wreath.'],
  ],
  editorial: [
    [37, 'Your sunset beach, in black and white with big type.'],
    [40, 'A mountain selfie, like a magazine cover.'],
    [44, 'All four of you on a trip, bold and modern.'],
  ],
  graphic: [
    [35, 'All four of you laughing, in bold color.'],
    [42, 'Big laughs in the waves, bright and playful.'],
    [36, 'Everyone on the swing, in a round crop.'],
  ],
  handwritten: [
    [45, 'Close together on the grass, with a handwritten note.'],
    [43, 'A candid moment, with a handwritten note.'],
    [47, 'A sunny lunch outside, as a taped snapshot.'],
  ],
};
const FALLBACK: Record<string, string> = {
  traditional: 'A full wreath that keeps the whole photo and the focus on you.',
  editorial: 'One photo, large, with big type: simple and modern.',
  graphic: 'Bold color and a round crop make any photo feel joyful.',
  handwritten: 'A snapshot with a handwritten note.',
};
/** Collage order: spread across the year, so the six tiles tell a story. */
const COLLAGE_ORDER = [46, 37, 38, 35, 39, 44, 42, 45, 40, 36, 43, 47, 41];

export type Rec = { dir: string; photos: number[]; why: string };

export function collagePhotos(available: number[], first?: number) {
  const list = [...(first != null ? [first] : []), ...COLLAGE_ORDER.filter((p) => available.includes(p) && p !== first), ...available.filter((p) => !COLLAGE_ORDER.includes(p) && p !== first)];
  return list.slice(0, 6);
}

/** True reasons for the generated directions, per photo. Only photos with a prepared image appear. */
const GEN_WHY: Record<string, Record<number, string>> = {
  watercolor: { 45: 'All four of you on the grass, painted in watercolor.' },
  winter: { 37: 'Your sunset beach walk, now in snowy woods.' },
  cabin: { 45: 'The four of you, by the fire in a cozy cabin.' },
};
// Painted frames have a tall or round window: only photos where every face fits (data/faces.ts, card/frames.ts fits()).
FIT.ribbon = [[44, 'All four of you close together, faces clear: it fills the tall painted arch.']];
FIT.classic = [[36, 'Everyone close on the swing, in a gold circle.'], [44, 'All four of you close together, in a gold circle.']];
FIT.botanical = [[36, 'Everyone close on the swing, among watercolor leaves.'], [44, 'All four of you close together, among watercolor leaves.']];
FIT.snowy = [[44, 'All four of you close together, over a snowy valley.']];
FIT.village = [[44, 'All four of you close together, under the stars.']];
FIT.santa = [[44, 'All four of you close together, in a gold circle beside Santa.'], [36, 'Everyone close on the swing, beside Santa.']];
FIT.globe = [
  [46, 'Snow and hats, made for a snow globe.'],
  [40, 'A mountain selfie, inside a snow globe.'],
];

FALLBACK.globe = 'Any photo looks magical inside a snow globe.';
FIT.vintage = [[44, 'Travelling with backpacks, as an airmail postcard.']];

/** Three directions for the photos she shared, each a different approach: keep, reimagine and art, when possible. */
export function recommend(available: number[]): Rec[] {
  const keep = recommendKeep(available);
  const gen = (ids: string[]): Rec | null => {
    for (const d of ids) {
      const why = GEN_WHY[d] ?? {};
      const p = available.find((x) => why[x] && variants(x, directionById(d).effect!).length);
      if (p != null) return { dir: d, photos: [p], why: why[p] };
    }
    return null;
  };
  const art = gen(['watercolor', 'storybook']);
  const re = gen(['winter', 'cabin', 'studio'].filter((d) => !(art && d === 'cabin' && art.photos[0] === 45 && available.includes(37))));
  const out: Rec[] = [keep[0], re, art].filter((r): r is Rec => !!r);
  for (const r of keep.slice(1)) { if (out.length >= 3) break; if (!out.some((o) => o.dir === r.dir)) out.push(r); }
  return out.slice(0, 3);
}

/** "Keep my photo" directions, ranked for her photos. */
function recommendKeep(available: number[]): Rec[] {
  const recs: (Rec & { score: number })[] = [];
  if (available.length >= 6) {
    const beach = available.some((p) => p === 37 || p === 42), snow = available.includes(46);
    const span = beach && snow ? 'from the beach to the snow' : 'from different moments';
    recs.push({ dir: 'collage', photos: collagePhotos(available), why: `${available.length} photos ${span}, in one card.`, score: available.length >= 10 ? 3.2 : 3 });
  }
  const used = new Set<number>();
  const order = ['ribbon', 'traditional', 'graphic', 'editorial', 'handwritten', 'globe'];
  const ranked = order.map((d) => ({ d, best: FIT[d].findIndex(([p]) => available.includes(p)) }))
    .sort((a, b) => (a.best < 0 ? 9 : a.best) - (b.best < 0 ? 9 : b.best));
  for (const { d } of ranked) {
    const hit = FIT[d].find(([p]) => available.includes(p) && !used.has(p)) ?? FIT[d].find(([p]) => available.includes(p));
    if (hit) { used.add(hit[0]); recs.push({ dir: d, photos: [hit[0]], why: hit[1], score: (d === 'ribbon' ? 2.8 : 2.6) - FIT[d].indexOf(hit) * 0.3 }); continue; }
    if (!FALLBACK[d]) continue; // painted frames: only with a photo that fits
    const any = available.find((p) => !used.has(p)) ?? available[0];
    if (any != null) { used.add(any); recs.push({ dir: d, photos: [any], why: FALLBACK[d], score: 1 }); }
  }
  return recs.sort((a, b) => b.score - a.score).map(({ score: _s, ...r }) => r);
}

/** When she chose the photo first: three directions for that one photo, each reason true of it. */
export function recommendFor(photo: number, available: number[]): Rec[] {
  const out: Rec[] = [];
  const add = (d: string, why: string | undefined) => { if (why && out.length < 3 && !out.some((o) => o.dir === d)) out.push({ dir: d, photos: [photo], why }); };
  for (const d of ['watercolor', 'storybook', 'winter', 'cabin', 'studio']) {
    const dd = directionById(d);
    if (variants(photo, dd.effect!).length) add(d, GEN_WHY[d]?.[photo]);
    if (out.length >= 2) break;
  }
  for (const d of ['botanical', 'vintage', 'ribbon', 'classic', 'traditional', 'handwritten', 'editorial', 'graphic', 'globe']) add(d, FIT[d]?.find(([p]) => p === photo)?.[1]);
  for (const d of ['traditional', 'globe', 'handwritten']) add(d, FALLBACK[d]);
  void available;
  return out;
}

/** The photos Ace suggests leading with, best first, each with a reason that is visibly true of it. */
export const LEAD_PHOTOS: [number, string][] = [
  [44, 'All four of you close together, faces clear. It fits tall frames and postcards.'],
  [45, 'All four of you close, faces clear. It also works painted or by a fire.'],
  [46, 'Snow and hats: wintry without any edits.'],
  [38, 'String lights and a sparkler already feel festive.'],
  [37, 'Open sky above you, with room for a greeting. It can become a snowy walk.'],
  [35, 'All four of you laughing, faces clear.'],
];

/**
  A painted frame only when every face fits its window (card/frames.ts). Otherwise the
  full festive wreath, which keeps the whole photo, so nobody is cut off.
*/
export const frameOk = (d: Direction, photo: number | null | undefined) => { const f = LOOKS[d.look].frame; return !f || photo == null || fits(photo, FRAMES[f]); };
export const keepEveryone = (d: Direction, photo: number | null | undefined) => frameOk(d, photo) ? d : directionById('traditional');
