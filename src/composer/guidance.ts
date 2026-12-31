/*
  Guided composer logic. Two separate jobs:

  1. Predictive suggestions: short next phrases, like a phone keyboard's, that
     help her describe the card she wants in her first message: photos, then
     style and mood. Several are offered side by side and none is accepted for
     her. Nothing about sharing: that comes after the card (Sherry, Dec 30).
  2. Intent hint: only whether photos need importing (or an unfinished card
     bringing in), never a hint about later steps (audit observation 2).

  This is simple phrase matching, and it really runs in the prototype. The
  phrases are listed here so SUBMISSION-LOG.md can say exactly what it recognizes.
*/

export const STARTER = "I'd like to create a holiday card";

/*
  Suggestions follow what she has written so far, always toward describing her
  holiday card: what it is, then her photos, then a style, then a mood. Whatever
  she has already said is skipped; nothing is suggested once all four are there.
*/
const CARD = /\bcards?\b/i;
const MAKE = /\b(make|create|design|do|send|want|need|like|help me with|start)\s*(a|an|our|my)?$/i;
const PHOTOS = /\b(photos?|pictures?|pics?|images?|selfies?|of us|of the kids)\b/i;
const STYLE = /\b(vintage|retro|postcard|watercolou?r|painted|paint|illustrat\w*|ribbon|frame|border|collage|year in review|snow ?globe|snowy|winter|cabin|minimal\w*|modern|editorial|classic|traditional|handwritten|storybook|graphic|style|look)\b/i;
const MOOD = /\b(warm|nostalgic|bright|playful|fun|simple|elegant|calm|cheerful|joyful|cozy|whimsical|heartfelt|understated)\b/i;

const join = (text: string, phrase: string) => (/\s$/.test(text) ? phrase.replace(/^[,\s]+/, '') : phrase);

/** Next-phrase suggestions for the text before the caret. */
export function suggestionsFor(text: string, start: string = STARTER): string[] {
  if (text.trim() === '') return start ? [start] : [];
  const t = text.trimEnd();
  const out = (list: string[]) => list.map((p) => join(text, p));
  if (/\bfrom one I already started$/i.test(t)) return out([' in another app', ' in another tab']);
  if (/\b(already started|another app|another tab)\b/i.test(t)) return [];
  if (!CARD.test(t)) return MAKE.test(t) ? out([' a holiday card', ' a holiday card with our family photos']) : [];
  if (!PHOTOS.test(t)) return out([' with our family photos', ' from one I already started']);
  if (!STYLE.test(t)) return out([' in a vintage postcard style', ', painted in watercolor', ' with a hand-painted ribbon frame', ' as a year in review']);
  if (!MOOD.test(t)) return out([', warm and nostalgic', ', bright and playful', ', simple and elegant']);
  return [];
}

export type Intent = 'needsPhotos' | 'findPhotos' | 'draft' | null;

const NO_PHOTOS = /\b(nothing yet|no photos|don'?t have (any )?(photos|pictures)|without (photos|pictures))\b/i;
const DRAFT = /\b(already started|started (one|a card|it)|unfinished|half[- ]?(done|finished|made)|my draft|a draft|another app|another tab|where i left off|continue (my|the) card|i('ve| have)? started|finish (my|the)( holiday)? card|build on (my|the)( holiday)? card)\b/i;
const FIND = /\b(help|find|choose|choosing|pick|picking|select|which|best|suitable)\b[^.?!]{0,24}\b(photos?|pictures?|pics?|images?)\b/i;
const PHOTO_WORDS = /\b(photos?|pictures?|pics?|images?|selfies?)\b/i;

/** “Create an image of …” asks Ace for a new image, not for a card with her photos. */
const IMAGE_TASK = /\b(create|make|generate|draw)\s+(an?|the)\s+(image|picture)\b/i;

/** The one hint worth showing for this text, or none. */
export function intentFor(text: string, hasPhotos: boolean): Intent {
  if (NO_PHOTOS.test(text)) return null;
  if (DRAFT.test(text)) return 'draft';
  if (hasPhotos) return null;
  if (FIND.test(text)) return 'findPhotos';
  if (IMAGE_TASK.test(text) && !CARD.test(text)) return null;
  if (PHOTO_WORDS.test(text)) return 'needsPhotos';
  return null;
}

export const RECOGNIZED_PHOTO_WORDS = 'photo, photos, picture, pictures, pic, pics, image, images, selfie, selfies';
