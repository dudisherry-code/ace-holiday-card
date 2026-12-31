/*
  Holiday photo effects (proposed; generation is SIMULATED).

  A generative transformation of the source photo: a new setting, light or
  style around the same people. It is the photo layer, separate from the
  card's creative direction and from canvas edits.

  In the prototype, every "generated" image is a real, pre-made file in
  src/assets/effects/, named  <photoId>-<effect>-<variant>.jpg
  (for example 37-winter-1.jpg). Files are picked up automatically: an effect
  only appears for a photo when its image exists. Nothing is faked with CSS
  filters. The original photo is always kept and can be restored.
*/
import { photoById } from './photos';

export type EffectId = 'winter' | 'cozy' | 'portrait' | 'illustration' | 'storybook';
/** How far a look goes from her photo. Shown as a quiet label, never asked as a separate question. */
export type Level = 'keep' | 'reimagine' | 'art';
export const LEVEL_NAME: Record<Level, string> = { keep: 'Keep my photo', reimagine: 'Reimagine my photo', art: 'Turn us into art' };
export type Effect = { id: EffectId; name: string; detail: string; level: Exclude<Level, 'keep'> };

export const EFFECTS: Effect[] = [
  { id: 'winter', name: 'Winter wonderland', detail: 'The four of you in a snowy forest', level: 'reimagine' },
  { id: 'cozy', name: 'Cozy cabin', detail: 'Warm light, a fire and holiday sweaters', level: 'reimagine' },
  { id: 'portrait', name: 'Festive studio portrait', detail: 'A refined studio portrait with warm light', level: 'reimagine' },
  { id: 'illustration', name: 'Watercolor portrait', detail: 'Painted in watercolor, with a holly wreath', level: 'art' },
  { id: 'storybook', name: 'Storybook illustration', detail: 'A hand-painted, storybook family scene', level: 'art' },
];
export const effectById = (id: EffectId) => EFFECTS.find((e) => e.id === id)!;

/* Every image in src/assets/effects, keyed by file name without extension. */
const files = import.meta.glob('../assets/effects/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const ASSETS: Record<string, string> = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), url]));

const ASSETS_HAS = (e: EffectId) => Object.keys(ASSETS).some((k) => k.split('-')[1] === e);

/** Asset key: "37-winter-1". */
export const effectKey = (photo: number, effect: EffectId, variant: number) => `${photo}-${effect}-${variant}`;
export const parseKey = (key: string) => { const [p, e, v] = key.split('-'); return { photo: +p, effect: e as EffectId, variant: +v }; };
export const effectUrl = (key: string) => ASSETS[key];

/** Variants available for one photo and effect (1, 2, …). */
export function variants(photo: number, effect: EffectId) {
  const out: number[] = [];
  for (let v = 1; v < 10 && ASSETS[effectKey(photo, effect, v)]; v++) out.push(v);
  return out;
}
/** Effects that have at least one generated image for this photo. */
export const effectsFor = (photo: number) => EFFECTS.filter((e) => variants(photo, e.id).length > 0);

/** The photo as shown on the card: the accepted effect, or the original. */
export function photoSrc(effects: Record<number, string> | undefined, id: number) {
  const key = effects?.[id];
  return (key && ASSETS[key]) || photoById(id).src;
}

/**
 * Photos that already feel festive or wintry. Ace doesn't suggest a
 * transformation for them (the effects stay available in photo editing and chat).
 */
const ALREADY_FESTIVE = new Set([38, 46]);

/** Whether Ace should offer effects for this photo, with a reason true of it. */
export function offerFor(photo: number): string | null {
  if (ALREADY_FESTIVE.has(photo) || !effectsFor(photo).length) return null;
  const p = photoById(photo);
  if (p.setting === 'outdoor') return 'Love this photo but want a more festive setting? I can give it a holiday feel.';
  if (p.setting === 'indoor') return 'Love this photo? I can make the room feel like the holidays.';
  return null;
}

/** Custom look: maps her words to the nearest prepared effect (simulated). */
export function effectForWords(text: string): EffectId | null {
  const t = text.toLowerCase();
  if (/snow|winter|frost|ski|cabin|mountain/.test(t)) return 'winter';
  if (/fire|cozy|cosy|warm|living room|tree|candle|indoor|home/.test(t)) return 'cozy';
  if (/portrait|studio|elegant|formal|classic|velvet/.test(t)) return 'portrait';
  if (/storybook|gouache|drawn|drawing|sketch|cartoon/.test(t) && ASSETS_HAS('storybook')) return 'storybook';
  if (/paint|illustrat|drawn|drawing|sketch|watercolou?r|\bart\b|storybook|gouache|cartoon/.test(t)) return 'illustration';
  return null;
}
