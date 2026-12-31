import { asset } from './asset';
/*
  The family photos the prototype uses. They live in a "family_photos" folder in
  Downloads, as in Ace screenshot 04. Nothing here is shown before she imports it.
  Every description and reason must be visibly true of that photo.
*/
export type Photo = {
  id: number;
  file: string;
  src: string;
  alt: string;
  kb: number;
  setting: 'indoor' | 'outdoor' | 'winter';
  /** Short, true observations Ace can make about the photo. */
  note: string;
};

const raw: [number, string, string, number, Photo['setting'], string][] = [
  [35, 'sofa-laughing-four', 'On the sofa, all four laughing', 412, 'indoor', 'All four of you laughing, faces clear'],
  [36, 'garden-swing-four', 'On the garden swing', 388, 'outdoor', 'Everyone close together on the swing'],
  [37, 'beach-walk-four', 'Beach walk at sunset', 401, 'outdoor', 'Open sky above you, with room for a greeting'],
  [38, 'dinner-sparkler-four', 'Dinner with a sparkler', 436, 'indoor', 'String lights and a sparkler already feel festive'],
  [39, 'mixing-dough-four', 'Mixing dough in the kitchen', 352, 'indoor', 'Baking together, warm kitchen light'],
  [40, 'mountain-selfie-four', 'Mountain selfie', 297, 'outdoor', 'A close selfie with mountains behind'],
  [41, 'birthday-candles-four', 'Birthday candles', 365, 'indoor', 'A birthday cake, so it may read as a birthday'],
  [42, 'waves-four', 'Laughing in the waves', 344, 'outdoor', 'Big laughs, very summery'],
  [43, 'sofa-candid-four', 'On the sofa, candid', 318, 'indoor', 'Relaxed and candid at home'],
  [44, 'travel-backpacks-four', 'Travelling with backpacks', 329, 'outdoor', 'On a trip, all four in frame'],
  [45, 'lying-on-grass-four', 'Lying on the grass', 301, 'outdoor', 'All four of you lying close on the grass'],
  [46, 'snow-mountain-selfie-four', 'Snowy mountain selfie', 287, 'winter', 'Snow and hats: wintry without any edits'],
  [47, 'garden-lunch-four', 'Garden lunch', 340, 'outdoor', 'A sunny lunch outside'],
];

export const PHOTOS: Photo[] = raw.map(([id, slug, alt, kb, setting, note], i) => ({
  id,
  file: `IMG_${2041 + i * 3}.jpg`,
  src: asset(`photos/family-${id}-${slug}.jpg`),
  alt, kb, setting, note,
}));

export const FOLDER_NAME = 'family_photos';
export const photoById = (id: number) => PHOTOS.find((p) => p.id === id)!;

/** Ace's shortlist, in order. The first is "Ace's pick". */
export const PICKS = [38, 35, 46];
/** Good partners for the draft's empty photo space (the draft uses 45, outdoors on grass). */
export const DRAFT_PARTNERS = [37, 36, 47];
