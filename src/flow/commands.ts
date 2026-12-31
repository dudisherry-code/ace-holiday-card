/*
  Simulated understanding of typed edit requests. Simple phrase matching that
  really runs. With a part selected, requests apply to that part.
  Recognized phrases are listed in SUBMISSION-LOG.md.
*/
import type { EffectId } from '../data/effects';
import type { ShareIntent } from '../state/session';
import { GREETINGS, LOOKS, type FontId, type LookId } from '../data/looks';
import { PHOTOS } from '../data/photos';
import type { Card, Part, PhotoAdjust } from '../state/session';
import { MOODS, OVERLAYS, type MoodId, type OverlayId } from '../card/art';

export type Command =
  | { kind: 'edit'; change: Partial<Card>; note: string }
  | { kind: 'adjust'; adjust: Partial<PhotoAdjust>; note: string }
  | { kind: 'approve' }
  | { kind: 'share'; intent: ShareIntent }
  | { kind: 'decline'; text: string }
  | { kind: 'effects'; effect: EffectId | null }
  | { kind: 'directions' }
  | { kind: 'direction'; id: string }
  | { kind: 'builder'; step?: number }
  | { kind: 'combine'; ids: string[] }
  | { kind: 'refine' }
  | { kind: 'inspiration'; query: string; text: string }
  | { kind: 'variations' }
  | { kind: 'surprise' }
  | { kind: 'bonus'; id: BonusId }
  | { kind: 'unknown' };

const quoted = (t: string) => t.match(/["“'‘](.+?)["”'’]/)?.[1];

/** say "Peace and joy": exact words for the card, whatever those words mention. */
const SAY = /^\s*(?:please\s+)?(?:(?:make|have|let)\s+(?:it|the card)\s+|it should\s+)?say\s+["“'‘](.+)["”'’]\s*[.!]?\s*$/i;
const exactWords = (t: string) => t.match(SAY)?.[1].trim();

/** Only what she actually said. Anything missing is asked later; nothing is assumed. */
export function shareIntent(t: string): ShareIntent {
  const i: ShareIntent = {};
  if (/whats ?app/.test(t)) i.channel = 'whatsapp';
  else if (/\bi ?message|\btexts?\b|\bsms\b/.test(t)) i.channel = 'imessage';
  else if (/\be-?mail|\bby mail\b/.test(t)) i.channel = 'email';
  if (/\b(just the card|no message|without a message)\b/.test(t)) i.message = 'none';
  else if (/\b(same|one|short|a) (message|note)\b.*\b(everyone|all)\b|\bsame (message|note)\b/.test(t)) i.message = 'shared';
  else if (/\bpersonal(i[sz]ed)? (message|note|line)s?\b|\bpersonal touch\b|\b(message|note) for each\b/.test(t)) i.message = 'personal';
  if (/\bpersonali[sz]ed (holiday )?cards?\b|\b(their|each|with) (own )?names? (on|in) (the )?cards?\b|\bown versions?\b/.test(t)) i.cards = true;
  const g = /\bfamily\b/.test(t) ? 'Family' : /\bclose friends\b/.test(t) ? 'Close friends' : /\bcolleagues|work friends\b/.test(t) ? 'Colleagues' : null;
  if (g && /\b(only|just)\b|\b(to|with|for) (my|our|the) (family|close friends|colleagues|work friends)\b/.test(t)) i.group = g;
  return i;
}

export type BonusId = 'book' | 'ornament' | 'video' | 'shopping' | 'dinner' | 'reminder' | 'present';

/** Creative and follow-up requests. These work before a card exists too. */
/** Style names in her words, in the order she said them. */
export function styleIds(t: string): string[] {
  const keys: [RegExp, string][] = [
    [/ribbon|\bbow\b/, 'ribbon'], [/vintage|postcard|retro|nostalgic|old-fashioned/, 'vintage'], [/snow ?globe/, 'globe'],
    [/watercolou?r|\bpainted\b|painting/, 'watercolor'], [/storybook|children'?s book/, 'storybook'], [/cabin|fireplace|by the fire|\bcozy\b/, 'cabin'],
    [/winter wonderland|snowy (forest|woods)/, 'winter'], [/editorial|magazine/, 'editorial'], [/\bpine\b|wreath|traditional|botanical/, 'traditional'], [/collage|year in review/, 'collage'],
  ];
  return keys.map(([r, id]) => ({ id, at: t.search(r) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.id);
}

export function parseCreative(text: string): Command | null {
  if (exactWords(text)) return null;
  const t = text.toLowerCase();
  if (/\b(use (this|an|my|the) (image|picture|photo) (as|for) inspiration|inspiration (image|picture)|upload (an )?(image|picture) (as|for) inspiration)\b/.test(t)) return { kind: 'builder', step: 3 };
  const url = text.match(/https?:\/\/\S+/)?.[0];
  if (/\b(inspiration|ideas|references?)\b/.test(t) && (url || /\b(find|search|look|online|web|internet|show|browse)\b/.test(t))) return { kind: 'inspiration', query: url ?? '', text };
  if (/\b(pinterest|google images?)\b/.test(t) && /\b(find|search|look|browse|show|open)\b/.test(t)) return { kind: 'inspiration', query: '', text };
  const ids = styleIds(t);
  if (/\b(combine|mix|blend|merge)\b/.test(t) || (ids.length >= 2 && /\b(with|and|plus|but)\b/.test(t) && !/\bkeep our photo\b/.test(t))) return { kind: 'combine', ids };
  if (/\b(more )?(sophisticated|elegant|refined|premium|classy|understated)\b/.test(t)) return { kind: 'refine' };
  if (/\bstorybook|children'?s book\b/.test(t)) return { kind: 'direction', id: 'storybook' };
  if (/\b(vintage|postcard|retro|nostalgic|old-fashioned)\b/.test(t)) return { kind: 'direction', id: 'vintage' };
  if (/\bsurprise me\b/.test(t)) return { kind: 'surprise' };
  if (/\b(variations?|more like this|similar (options|versions|ones)|other versions of this)\b/.test(t)) return { kind: 'variations' };
  if (/\b(my own style|describe (my|our|a) (own )?(style|look)|build (my|a) style|style builder)\b/.test(t)) return { kind: 'builder' };
  if (url) return { kind: 'inspiration', query: url, text };
  if (/\bsnow ?globe\b/.test(t)) return { kind: 'direction', id: 'globe' };
  if (/\b(ribbon|bow) (frame|border|card)\b|\bhand-?painted (ribbon|frame)\b/.test(t)) return { kind: 'direction', id: 'ribbon' };
  if (/\bwatercolou?r\b|\bpaint(ed|ing)? (us|of us|the family)\b|\bturn us into (art|a painting)\b/.test(t)) return { kind: 'direction', id: 'watercolor' };
  if (/\b(cozy )?cabin\b|\bby the fire\b/.test(t)) return { kind: 'direction', id: 'cabin' };
  if (/\bwinter wonderland\b|\bsnowy (forest|woods)\b/.test(t)) return { kind: 'direction', id: 'winter' };
  if (/\byear in review\b|\bcollage\b/.test(t) && !/\b(video|slideshow)\b/.test(t)) return { kind: 'direction', id: 'collage' };
  if (/\bphoto ?book\b|\balbum\b/.test(t)) return { kind: 'bonus', id: 'book' };
  if (/\bornament\b/.test(t)) return { kind: 'bonus', id: 'ornament' };
  if (/\b(video|slideshow|montage)\b/.test(t)) return { kind: 'bonus', id: 'video' };
  if (/\b(present|gift)s? for (my|our) (son|daughter|kids?|children)\b/.test(t)) return { kind: 'bonus', id: 'present' };
  if (/\b(gifts?|shopping|presents?)\b/.test(t)) return { kind: 'bonus', id: 'shopping' };
  if (/\b(dinner|menu|recipes?|meal)\b/.test(t)) return { kind: 'bonus', id: 'dinner' };
  if (/\bremind(er)?\b/.test(t)) return { kind: 'bonus', id: 'reminder' };
  return null;
}

export function parse(text: string, card: Card, part: Part | null): Command {
  const words = exactWords(text);
  // Her words go to the greeting, unless she's working on the signature.
  if (words) return part === 'signature'
    ? { kind: 'edit', change: { signature: words }, note: `Signed it “${words}”.` }
    : { kind: 'edit', change: { greeting: words }, note: `Changed the greeting to “${words}”.` };
  const t = text.toLowerCase();
  const creative = parseCreative(text);
  if (creative) return creative;
  if (/\b(approve|looks good|love it|it'?s perfect|done editing|ready to send)\b/.test(t)) return { kind: 'approve' };
  if (/\b(send|share|email|mail) (it|this|them|the cards?)\b|\bsend to\b|\b(share|send)\b.*\b(cards?|everyone|whatsapp|e-?mail|imessage|family|friends)\b/.test(t)) return { kind: 'share', intent: shareIntent(t) };

  if (/\b(other|different|more) (directions?|styles?|designs?|templates?|layouts?)\b|\bshow me (directions|styles|designs)\b/.test(t)) return { kind: 'directions' };

  // Changing people's faces or bodies is out of bounds: offer what Ace can do instead.
  if (/\b(younger|older|thinner|slimmer|skinnier|smooth(er)? skin|wrinkles|face ?swap|change (my|our|his|her|their) (face|hair|body|eyes)|make (me|us|him|her|them) look (younger|older|thinner|slimmer|better|taller))\b/.test(t)) {
    return { kind: 'decline', text: 'I keep everyone looking like themselves, so the card is truly yours. I can change the setting around you instead, like snow, a cozy room or a portrait backdrop, or try a different direction for the card.' };
  }
  // Holiday photo effects: a new setting or an artistic take, same people (simulated with prepared images).
  if (/\b(cartoon|anime|storybook|paint(ed|ing)?|watercolou?r|sketch|oil painting)\b|\billustrat\w* (of|version of) (us|the photo|our photo)\b/.test(t)) return { kind: 'effects', effect: 'illustration' };
  if (/\b(snowy|winter wonderland|in the snow|snow (behind|around))\b.*\b(setting|background|scene|us|photo)\b|\bmake (it|the photo) (snowy|wintry)\b/.test(t)) return { kind: 'effects', effect: 'winter' };
  if (/\b(fireplace|cozy room|living room|christmas tree|holiday room)\b/.test(t)) return { kind: 'effects', effect: 'cozy' };
  if (/\b(portrait (setting|backdrop|studio)|studio portrait|formal portrait)\b/.test(t)) return { kind: 'effects', effect: 'portrait' };
  if (/\b(festive|holiday) (setting|feel|background|backdrop|effects?|look)\b|\bphoto effects?\b|\bmore festive\b/.test(t)) return { kind: 'effects', effect: null };
  const mood: MoodId | null = /golden|sunset|sunlit/.test(t) ? 'golden' : /frost|icy|cool tone|cooler tone/.test(t) ? 'frost' : /candle/.test(t) ? 'candle' : /\b(film|vintage|retro|analog)\b/.test(t) ? 'film' : /black (and|&) white|\bb&w\b|monochrome|grayscale|greyscale/.test(t) ? 'mono' : null;
  if (mood) return { kind: 'adjust', adjust: { mood }, note: `Gave the photo a ${MOODS[mood].name.toLowerCase()} mood. Light and color only.` };
  const overlay: OverlayId | null = /bokeh|twinkl|fairy lights|sparkl/.test(t) ? 'bokeh' : /falling snow|snowfall|snowflakes/.test(t) ? 'snow' : /light leak|warm light|glow from the side/.test(t) ? 'leak' : /vignette|darker edges/.test(t) ? 'vignette' : null;
  if (overlay) return { kind: 'adjust', adjust: { overlay }, note: `Added ${OVERLAYS[overlay].name.toLowerCase()} over the photo.` };
  const illus: LookId | null = /pine|evergreen|branch|berr/.test(t) ? 'evergreen' : /village|houses|rooftops|town/.test(t) ? 'village' : /ornament|bauble/.test(t) ? 'ornaments' : /botanical|leaves|eucalyptus|greenery/.test(t) ? 'botanical' : /illustrat\w* (border|frame)|drawn border|hand-?drawn (border|frame)/.test(t) ? 'evergreen' : null;
  if (illus) return { kind: 'edit', change: { look: illus, frame: null, font: LOOKS[illus].font, layout: 'framed', photos: [card.photos.find((p) => p != null) ?? null] }, note: `Changed the look to ${LOOKS[illus].name}, an illustration around your photo.` };

  const target: Part | null =
    /\b(greeting|text|words?|title)\b/.test(t) ? 'greeting'
    : /\b(sign|signature|signed)\b/.test(t) ? 'signature'
    : /\b(photo|picture|image|light|brighter|darker|warmer|cooler|crop|zoom)\b/.test(t) ? 'photo'
    : /\b(frame|border|look|style|template|background)\b/.test(t) ? 'frame'
    : part;

  if (target === 'signature') {
    const q = quoted(text) ?? text.match(/sign(?:ed)?(?: it)?(?: as| with)?\s+(.+)$/i)?.[1];
    if (/\b(remove|no signature|delete)\b/.test(t)) return { kind: 'edit', change: { signature: '' }, note: 'Removed the signature.' };
    if (q) return { kind: 'edit', change: { signature: q.trim() }, note: `Signed it “${q.trim()}”.` };
  }
  if (target === 'greeting') {
    const q = quoted(text) ?? text.match(/(?:say|to read|change (?:it|the greeting) to|make it say)\s+(.+)$/i)?.[1];
    if (q) return { kind: 'edit', change: { greeting: q.trim() }, note: `Changed the greeting to “${q.trim()}”.` };
    if (/\bshort(er)?\b/.test(t)) { const g = [...GREETINGS].sort((a, b) => a.length - b.length)[0]; return { kind: 'edit', change: { greeting: g }, note: `Changed the greeting to “${g}”.` }; }
    if (/\b(bigger|larger)\b/.test(t)) return { kind: 'edit', change: { size: card.size === 'S' ? 'M' : 'L' }, note: 'Made the greeting bigger.' };
    if (/\bsmaller\b/.test(t)) return { kind: 'edit', change: { size: card.size === 'L' ? 'M' : 'S' }, note: 'Made the greeting smaller.' };
    const font: FontId | null = /script|handwrit|cursive/.test(t) ? 'script' : /serif|elegant|classic font/.test(t) ? 'serif' : /clean|simple|modern font|sans/.test(t) ? 'sans' : null;
    if (font) return { kind: 'edit', change: { font }, note: 'Changed the greeting’s font.' };
    if (/\b(sky|over the photo|on the photo|top)\b/.test(t)) return { kind: 'edit', change: { place: 'over' }, note: 'Moved the greeting onto the photo.' };
    if (/\b(below|under|bottom)\b/.test(t)) return { kind: 'edit', change: { place: 'below' }, note: 'Moved the greeting below the photo.' };
    if (/\b(different|another|other)\b/.test(t)) { const g = GREETINGS[(GREETINGS.indexOf(card.greeting) + 1) % GREETINGS.length]; return { kind: 'edit', change: { greeting: g }, note: `Changed the greeting to “${g}”.` }; }
  }
  if (target === 'photo') {
    if (/\b(brighter|lighter|brighten)\b/.test(t)) return { kind: 'adjust', adjust: { light: Math.min(1.35, card.adjust.light + 0.12) }, note: 'Brightened the photo.' };
    if (/\b(darker|darken)\b/.test(t)) return { kind: 'adjust', adjust: { light: Math.max(0.8, card.adjust.light - 0.1) }, note: 'Darkened the photo a little.' };
    if (/\b(warmer|cozier|warm)\b/.test(t)) return { kind: 'adjust', adjust: { warmth: Math.min(3, card.adjust.warmth + 1) }, note: 'Warmed up the light.' };
    if (/\b(winter|snow|cooler|wintry)\b/.test(t)) return { kind: 'adjust', adjust: { glow: true }, note: 'Added a soft winter glow.' };
    // Reposition inside its frame: a small nudge, with a touch of zoom so no edge ever shows.
    const dir = /\b(move|shift|nudge|slide)\b/.test(t) ? (/\bleft\b/.test(t) ? -1 : /\bright\b/.test(t) ? 1 : 0) : 0;
    if (dir) return { kind: 'adjust', adjust: { x: Math.max(-12, Math.min(12, card.adjust.x + dir * 5)), zoom: Math.max(card.adjust.zoom, 1.1) }, note: `Moved the photo a little to the ${dir < 0 ? 'left' : 'right'} inside its frame. Nothing else changed.` };
    if (/\b(zoom in|closer|crop)\b/.test(t)) return { kind: 'adjust', adjust: { zoom: Math.min(1.8, card.adjust.zoom + 0.15) }, note: 'Cropped in a little closer.' };
    const found = PHOTOS.find((p) => p.alt.toLowerCase().split(/[ ,]+/).some((w) => w.length > 4 && t.includes(w)));
    if (found && /\b(use|swap|switch|replace|change)\b/.test(t)) return { kind: 'edit', change: { photos: [found.id, ...card.photos.slice(1)] }, note: `Swapped in your photo “${found.alt}”.` };
  }
  if (target === 'frame') {
    const look = (Object.keys(LOOKS) as LookId[]).find((l) => l !== 'foldline' && t.includes(l));
    if (look) return { kind: 'edit', change: { look, frame: null }, note: `Changed the look to ${LOOKS[look].name}.` };
  }
  return { kind: 'unknown' };
}

/**
  Her own idea, in her words, mapped to the closest directions Ace can make
  (simulated understanding: keywords, not a language model). Returns one id,
  or a frame and a photo treatment to combine, or null when nothing fits.
*/
export function interpretIdea(text: string): string[] | null {
  const t = text.toLowerCase();
  const ids = styleIds(t);
  const more: [RegExp, string][] = [
    [/\b(snow|snowy|winter|frost|icy|sledding|ski)\b/, 'winter'],
    [/\b(fire|fireplace|candle|warm|hygge|cocoa|blanket)\b/, 'cabin'],
    [/\b(paint|painted|drawn|drawing|illustrat\w*|art|artsy|cartoon|sketch|storybook|fairy ?tale)\b/, 'watercolor'],
    [/\b(old|retro|antique|nostalgi\w*|grandma'?s|classic postcard|stamp|airmail)\b/, 'vintage'],
    [/\b(elegant|minimal\w*|modern|clean|sleek|sophisticated|black and white|magazine|luxur\w*)\b/, 'editorial'],
    [/\b(magic\w*|dream\w*|whimsical|enchanted|glitter|sparkl\w*|globe)\b/, 'globe'],
    [/\b(memories|our year|highlights|many photos|all (our|the) photos|story|timeline)\b/, 'collage'],
    [/\b(floral|flowers|wreath|holly|garland|botanical|greenery|ribbon|bow|hand-?made|stationery)\b/, 'ribbon'],
    [/\b(pine|forest|woods|tree|evergreen|traditional|wreath)\b/, 'traditional'],
  ];
  const extra = more.filter(([r]) => r.test(t)).map(([, id]) => id);
  const all = [...new Set([...ids, ...extra])];
  return all.length ? all.slice(0, 2) : null;
}
