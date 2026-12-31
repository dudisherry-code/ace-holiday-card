/*
  Inspiration references for the simulated Google Images and Pinterest pages.

  "found" references are real images from Wikimedia Commons, all public
  domain or CC0 (sources and credits below and in assets/inspo/SOURCES.md).
  "made" references are layouts drawn for this prototype in code, around
  CC0 photos; they are credited as such and use an invented site name.

  None of them show Rachel's family. Her photos never go to these pages:
  Ace reads the references and makes an original card from her own photos.

  For each reference, Ace knows the closest card direction and the parts
  she might like: its design (frame, border, illustration), its lettering
  and its colors. That's how "the ribbon from this one and the typography
  from that one" becomes a real card.
*/
import type { FontId } from './looks';
import santaDetail from '../assets/inspo/santa-detail.png';
import w0 from '../assets/inspo/w0.jpg';
import w1 from '../assets/inspo/w1.jpg';
import w2 from '../assets/inspo/w2.jpg';
import w3 from '../assets/inspo/w3.jpg';
import w6 from '../assets/inspo/w6.jpg';
import w8 from '../assets/inspo/w8.jpg';
import w9 from '../assets/inspo/w9.jpg';
import w10 from '../assets/inspo/w10.jpg';
import w11 from '../assets/inspo/w11.jpg';
import w14 from '../assets/inspo/w14.jpg';
import w15 from '../assets/inspo/w15.jpg';
import w16 from '../assets/inspo/w16.jpg';
import w17 from '../assets/inspo/w17.jpg';
import w18 from '../assets/inspo/w18.jpg';
import w21 from '../assets/inspo/w21.jpg';
import w22 from '../assets/inspo/w22.jpg';
import w23 from '../assets/inspo/w23.jpg';
import w24 from '../assets/inspo/w24.jpg';
import w26 from '../assets/inspo/w26.jpg';
import w27 from '../assets/inspo/w27.jpg';
import w28 from '../assets/inspo/w28.jpg';
import w29 from '../assets/inspo/w29.jpg';
import w30 from '../assets/inspo/w30.jpg';
import w32 from '../assets/inspo/w32.jpg';

export type Platform = 'google' | 'pinterest';
export const PLATFORM_NAME: Record<Platform, string> = { google: 'Google Images', pinterest: 'Pinterest' };

export type Made = 'ribbon' | 'editorial' | 'yir' | 'playful';
export type Ref = {
  id: string;
  kind: 'found' | 'made';
  img: string;               // for "made", the CC0 photo inside the layout
  w: number; h: number;      // aspect of the tile
  made?: Made;
  title: string;
  site: string;              // where it's from, as a results page shows it
  credit: string;            // author or maker, and license
  url?: string;              // source page, for the documentation
  dir: string;               // closest card direction
  font: FontId;
  ink?: string;              // greeting color, when the lettering has a clear one
  look: string;              // what Ace calls its design, e.g. "the red bow"
  type: string;              // what Ace calls its lettering
  palette: string;           // what Ace calls its colors
  playful?: boolean;
  tags: string[];
};

const COMMONS = 'commons.wikimedia.org';
const C = (f: string) => `https://commons.wikimedia.org/wiki/File:${f}`;
const MADE_SITE = 'pineandpaper.example';

export const REFS: Ref[] = [
  // ---------- Made for the prototype: layouts around CC0 photos ----------
  { id: 'm-ribbon', kind: 'made', made: 'ribbon', img: w26, w: 4, h: 5, title: 'Hand-painted ribbon card, joy & peace', site: MADE_SITE, credit: 'Layout made for this prototype; photo by Annie Spratt, CC0',
    dir: 'ribbon', font: 'script', ink: '#9b2c2c', look: 'the hand-painted ribbon', type: 'the flowing script', palette: 'the cream and deep red', tags: ['ribbon', 'hand-painted', 'stationery', 'bow', 'painted', 'christmas', 'holiday', 'card'] },
  // Supplied by Sherry (Dec 31): a vintage watercolor Santa. Choosing it leads to the matching Santa frame.
  { id: 'santa', kind: 'found', img: santaDetail, w: 490, h: 552, title: 'Vintage watercolor Santa illustration', site: 'Supplied artwork', credit: 'Watercolor illustration supplied for this prototype',
    dir: 'santa', font: 'script', ink: '#8e1b21', look: 'the watercolor Santa', type: 'the hand-lettered script', palette: 'the warm red and pine green', tags: ['vintage', 'watercolor', 'santa', 'botanical', 'illustrated', 'holiday', 'card', 'christmas', 'painted'] },
  { id: 'm-editorial', kind: 'made', made: 'editorial', img: w22, w: 4, h: 5, title: 'Minimal editorial holiday card', site: MADE_SITE, credit: 'Layout made for this prototype; photo by Birch Landing Home, CC0',
    dir: 'editorial', font: 'italic', ink: '#1c1c1c', look: 'the magazine layout', type: 'the large italic type', palette: 'the white space and red accents', tags: ['editorial', 'modern', 'minimal', 'family', 'typography', 'holiday', 'card', 'elegant'] },
  { id: 'm-yir', kind: 'made', made: 'yir', img: w32, w: 1, h: 1, title: 'Our year in pictures, photo card', site: MADE_SITE, credit: 'Layout made for this prototype; photos by Annie Spratt, Wilfredo Rodríguez and Michael Pardo, CC0',
    dir: 'collage', font: 'serif', ink: '#ffffff', look: 'the photo grid', type: 'the classic serif title', palette: 'the warm red title tile', tags: ['year', 'review', 'collage', 'grid', 'photo', 'creative', 'memories', 'card', 'family'] },
  { id: 'm-playful', kind: 'made', made: 'playful', img: w30, w: 4, h: 5, title: 'Merry & bright, bold photo card', site: MADE_SITE, credit: 'Layout made for this prototype; photo by Wilfredo Rodríguez, CC0',
    dir: 'graphic', font: 'bold', ink: '#fff4d6', look: 'the round photo and confetti', type: 'the bold capitals', palette: 'the bright red and gold', playful: true, tags: ['playful', 'bold', 'fun', 'graphic', 'bright', 'photo', 'card', 'modern'] },

  // ---------- Found: public domain and CC0 images on Wikimedia Commons ----------
  { id: 'w0', kind: 'found', img: w0, w: 800, h: 505, title: '“A merry Christmas,” village scene, 1870–1900', site: COMMONS, credit: 'Unknown author, public domain (via DPLA)', url: C('%22A_merry_Christmas.%22_-_DPLA_-_6db1f61ebbc0136d2434b17034c5f48f.jpg'),
    dir: 'village', font: 'script', ink: '#2d2418', look: 'the snowy village illustration', type: 'the hand-lettered script', palette: 'the faded winter tones', tags: ['vintage', 'nostalgic', 'illustrated', 'postcard', 'snow', 'village', 'christmas'] },
  { id: 'w1', kind: 'found', img: w1, w: 508, h: 800, title: 'A Happy Christmas to You, postcard, 1906', site: COMMONS, credit: 'Unknown author, public domain (NYPL)', url: C('A_Happy_Christmas_To_You._(NBY_418738).jpg'),
    dir: 'snowy', font: 'serif', ink: '#9b2c2c', look: 'the poinsettias in the snow', type: 'the small engraved lettering', palette: 'the soft green and red', tags: ['vintage', 'postcard', 'nostalgic', 'illustrated', 'poinsettia', 'snow', 'christmas'] },
  { id: 'w2', kind: 'found', img: w2, w: 513, h: 800, title: 'A happy Christmas, robin and holly, 1906', site: COMMONS, credit: 'Unknown author, public domain (NYPL)', url: C('A_happy_Christmas._(NBY_418054).jpg'),
    dir: 'classic', font: 'script', ink: '#9b2c2c', look: 'the holly and robin', type: 'the gold script', palette: 'the gold and holly green', tags: ['vintage', 'illustrated', 'nostalgic', 'postcard', 'holly', 'robin', 'christmas', 'painted'] },
  { id: 'w3', kind: 'found', img: w3, w: 515, h: 800, title: 'A Merry Christmas postcard, pine sprig vignette', site: COMMONS, credit: 'Public domain, shared by totallymystified', url: C('A_Merry_Christmas_postcard_(24339277447).jpg'),
    dir: 'snowy', font: 'serif', ink: '#23385a', look: 'the pine sprig vignette', type: 'the delicate serif', palette: 'the pale blue and white', tags: ['vintage', 'postcard', 'elegant', 'pine', 'illustrated', 'christmas', 'nostalgic'] },
  { id: 'w6', kind: 'found', img: w6, w: 800, h: 633, title: 'Fröhliche Weihnachten, pine cone postcard, 1905', site: COMMONS, credit: 'Unknown author, public domain', url: C('AK_-_Fr%C3%B6hliche_Weihnachten_-_Tannenzapfen_-_1905.jpg'),
    dir: 'vintage', font: 'script', ink: '#2d2418', look: 'the postcard back with its stamp', type: 'the handwritten lettering', palette: 'the aged paper', tags: ['vintage', 'postcard', 'stamp', 'nostalgic', 'pine', 'illustrated', 'christmas', 'photo'] },
  { id: 'w8', kind: 'found', img: w8, w: 800, h: 508, title: 'Christmas Greetings, Snows and Holly series, 1909', site: COMMONS, credit: 'Unknown author, public domain (NYPL)', url: C('Christmas_Greetings._(Christmas_Snows_and_Holly_Sprigs_Series_2)_(NBY_420055).jpg'),
    dir: 'winter', font: 'serif', ink: '#f1e2b8', look: 'the winter sunset scene', type: 'the blue engraved caps', palette: 'the sunset reds', tags: ['vintage', 'winter', 'snow', 'forest', 'nostalgic', 'postcard', 'scene', 'christmas'] },
  { id: 'w9', kind: 'found', img: w9, w: 515, h: 800, title: 'Christmas Greetings, forest at dusk, 1909', site: COMMONS, credit: 'Unknown author, public domain (NYPL)', url: C('Christmas_Greetings._(Christmas_Snows_and_Holly_Sprigs_Series_2)_(NBY_420628).jpg'),
    dir: 'winter', font: 'serif', ink: '#f1e2b8', look: 'the forest at dusk', type: 'the small caps', palette: 'the dusk tones', tags: ['vintage', 'winter', 'forest', 'scene', 'nostalgic', 'postcard', 'christmas'] },
  { id: 'w10', kind: 'found', img: w10, w: 519, h: 800, title: 'Bright be your Christmas, holly border', site: COMMONS, credit: 'Unknown author, public domain (NYPL)', url: C('Bright_be_your_Christmas,_little_girl_petting_her_cat_(NBY_17765).jpg'),
    dir: 'classic', font: 'serif', ink: '#21412f', look: 'the holly border', type: 'the storybook lettering', palette: 'the deep blue and green', tags: ['vintage', 'illustrated', 'holly', 'border', 'nostalgic', 'postcard', 'christmas', 'playful'] },
  { id: 'w11', kind: 'found', img: w11, w: 800, h: 591, title: 'Christmas card by Helga von Cramm, alpine flowers, c. 1880', site: COMMONS, credit: 'Helga von Cramm, public domain', url: C('Christmas_card_by_Helga_von_Cramm._Aster_Alpinus,_Usnea_Barbata_and_Lake_of_Geneva._Chromolithograph.jpg'),
    dir: 'botanical', font: 'italic', ink: '#21412f', look: 'the hand-painted botanicals', type: 'the fine italic', palette: 'the soft botanical colors', tags: ['hand-painted', 'painted', 'botanical', 'stationery', 'elegant', 'vintage', 'illustrated', 'watercolor'] },
  { id: 'w14', kind: 'found', img: w14, w: 508, h: 800, title: 'A family in the snow, illustrated card, 1880', site: COMMONS, credit: 'Unknown artist, CC0', url: C('Ansichtkaart_thema_liefdesparen_afbeelding_van_een_gezin_in_de_sneeuw,_asset_D29gjDhYXQIiZVAECrFxzesd.tif'),
    dir: 'watercolor', font: 'script', ink: '#9b2c2c', look: 'the illustrated family', type: 'the signed script', palette: 'the painted winter colors', tags: ['illustrated', 'family', 'nostalgic', 'painted', 'vintage', 'snow', 'storybook', 'postcard', 'christmas'] },
  { id: 'w15', kind: 'found', img: w15, w: 800, h: 539, title: '“Cast dull care away,” 1912', site: COMMONS, credit: 'Shared by Jim Griffin, CC0', url: C('%22Cast_dull_care_away%22_--_1912_(52581123748).jpg'),
    dir: 'graphic', font: 'bold', ink: '#c8a85b', look: 'the bold red and gold design', type: 'the big red lettering', palette: 'the red and gold', playful: true, tags: ['vintage', 'playful', 'bold', 'fun', 'illustrated', 'postcard', 'christmas', 'santa'] },
  { id: 'w16', kind: 'found', img: w16, w: 418, h: 800, title: 'Christmas card with violets, circa 1900', site: COMMONS, credit: 'Public domain, shared by Chordboard', url: C('Christmas_Card_03_circa_1900.jpg'),
    dir: 'handwritten', font: 'script', ink: '#23385a', look: 'the violets and gilt frame', type: 'the delicate script', palette: 'the violet and gold', tags: ['vintage', 'elegant', 'painted', 'stationery', 'nostalgic', 'christmas', 'card'] },
  { id: 'w17', kind: 'found', img: w17, w: 800, h: 791, title: 'A happy Christmas to you, Raphael Tuck & Sons, 1880s', site: COMMONS, credit: 'Raphael Tuck & Sons, public domain', url: C('Christmas_card_-_Girl_at_the_beach_-_Raphael_Tuck_%26_Sons.jpg'),
    dir: 'globe', font: 'script', ink: '#23385a', look: 'the round vignette', type: 'the gothic script', palette: 'the pale sea colors', tags: ['vintage', 'illustrated', 'nostalgic', 'beach', 'round', 'christmas', 'card'] },
  { id: 'w18', kind: 'found', img: w18, w: 800, h: 746, title: 'A Merry Christmas and a Happy New Year, palette card, 1880', site: COMMONS, credit: 'Library of Congress, public domain', url: C('A_Merry_Christmas_and_a_Happy_New_Year_LCCN2015651613.jpg'),
    dir: 'graphic', font: 'serif', ink: '#c8a85b', look: 'the painter’s palette shape', type: 'the curved serif', palette: 'the gold and black', playful: true, tags: ['vintage', 'playful', 'fun', 'painted', 'cat', 'christmas', 'new year', 'card'] },
  { id: 'w21', kind: 'found', img: w21, w: 506, h: 800, title: 'Christmas Greetings, snowy path, 1906', site: COMMONS, credit: 'Unknown author, public domain (NYPL)', url: C('Christmas_Greetings._(NBY_418375).jpg'),
    dir: 'winter', font: 'serif', ink: '#f1e2b8', look: 'the snowy path', type: 'the gilt lettering', palette: 'the winter whites', tags: ['vintage', 'winter', 'snow', 'nostalgic', 'postcard', 'scene', 'christmas'] },
  { id: 'w22', kind: 'found', img: w22, w: 800, h: 533, title: 'Christmas baubles on white', site: COMMONS, credit: 'Birch Landing Home, CC0', url: C('Christmas_Baubles_7482.jpg'),
    dir: 'editorial', font: 'italic', ink: '#9b2c2c', look: 'the minimal composition', type: 'the clean type', palette: 'the white and red', tags: ['minimal', 'modern', 'editorial', 'photo', 'ornament', 'red', 'elegant'] },
  { id: 'w23', kind: 'found', img: w23, w: 800, h: 532, title: 'Cottage door with a Christmas wreath', site: COMMONS, credit: 'Annie Spratt, CC0 (Unsplash)', url: C('Christmas_Wreath_(Unsplash).jpg'),
    dir: 'cabin', font: 'serif', look: 'the cozy cottage mood', type: 'a simple serif', palette: 'the muted greens', tags: ['photo', 'cozy', 'wreath', 'home', 'cabin', 'winter'] },
  { id: 'w24', kind: 'found', img: w24, w: 800, h: 600, title: 'Christmas wreath with a red bow', site: COMMONS, credit: 'MarkBuckawicki, CC0', url: C('Christmas_wreath_with_bow.jpg'),
    dir: 'ribbon', font: 'italic', ink: '#9b2c2c', look: 'the red bow', type: 'a fine italic', palette: 'the pine green and red', tags: ['ribbon', 'bow', 'wreath', 'photo', 'red', 'christmas', 'stationery'] },
  { id: 'w26', kind: 'found', img: w26, w: 800, h: 570, title: 'Pine woods from above', site: COMMONS, credit: 'Annie Spratt, CC0 (Unsplash)', url: C('Aerial_view_of_pine_woods_(Unsplash).jpg'),
    dir: 'editorial', font: 'sans', ink: '#ffffff', look: 'the pine forest', type: 'clean sans-serif type', palette: 'the deep greens', tags: ['photo', 'pine', 'forest', 'editorial', 'modern', 'minimal', 'winter'] },
  { id: 'w27', kind: 'found', img: w27, w: 800, h: 532, title: 'Vintage holiday cards, flat lay', site: COMMONS, credit: 'Annie Spratt, CC0 (Unsplash)', url: C('Annie_Spratt_2016-12-06_(Unsplash).jpg'),
    dir: 'collage', font: 'serif', look: 'the layered cards', type: 'the mix of old lettering', palette: 'the red, blue and cream', tags: ['vintage', 'collage', 'cards', 'flat lay', 'photo', 'memories', 'creative', 'year'] },
  { id: 'w28', kind: 'found', img: w28, w: 800, h: 529, title: 'Glass ornament on the tree', site: COMMONS, credit: 'Michael Pardo, CC0', url: C('Christmas_Morning_(23338591943).jpg'),
    dir: 'globe', font: 'script', look: 'the glass ornament', type: 'a soft script', palette: 'the red and sky blue', tags: ['photo', 'ornament', 'glass', 'tree', 'christmas', 'bokeh'] },
  { id: 'w29', kind: 'found', img: w29, w: 800, h: 533, title: 'Christmas card, blue snowflake', site: COMMONS, credit: 'Viscious-Speed, CC0', url: C('Christmas_Card_Blue.png'),
    dir: 'globe', font: 'sans', ink: '#ffffff', look: 'the glowing snowflake', type: 'the spaced capitals', palette: 'the blue and violet', playful: true, tags: ['graphic', 'snowflake', 'blue', 'modern', 'card', 'christmas', 'playful'] },
  { id: 'w30', kind: 'found', img: w30, w: 557, h: 800, title: 'Front door with a wreath, Quebec City', site: COMMONS, credit: 'Wilfredo Rodríguez, CC0', url: C('House_entrance_with_a_Christmas_wreath,_Vieux-Limoilou,_Quebec_City_02.jpg'),
    dir: 'traditional', font: 'serif', look: 'the wreath on the door', type: 'a classic serif', palette: 'the brick and green', tags: ['photo', 'wreath', 'home', 'door', 'winter', 'traditional'] },
  { id: 'w32', kind: 'found', img: w32, w: 799, h: 800, title: 'A beach in Sydney, from above', site: COMMONS, credit: 'Annie Spratt, CC0 (Unsplash)', url: C('A_beach_in_Sydney,_Australia.jpg'),
    dir: 'collage', font: 'sans', look: 'the bright summer photo', type: 'clean sans-serif type', palette: 'the turquoise', tags: ['photo', 'summer', 'beach', 'year', 'review', 'travel', 'memories'] },
];

export const refById = (id: string) => REFS.find((r) => r.id === id)!;
/** Extra CC0 photos the "made" layouts use. */
export const MADE_PHOTOS = { yir: [w32, w26, w28, w23, w30, w24], ribbon: w24 };

const WORDS = (q: string) => q.toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'cards', 'card', 'ideas', 'photo'].includes(w));

/** Results for a query: best matches first, the rest after, like a real results page. */
export function search(query: string, like: string[] = []): string[] {
  const words = WORDS(query);
  const likeTags = like.flatMap((id) => refById(id).tags);
  const score = (r: Ref) => words.reduce((n, w) => n + (r.tags.some((t) => t.startsWith(w.replace(/s$/, '')) || w.startsWith(t)) ? 2 : 0) + (r.title.toLowerCase().includes(w) ? 1 : 0), 0)
    + likeTags.filter((t) => r.tags.includes(t)).length + (r.kind === 'made' ? 0.5 : 0);
  return REFS.filter((r) => !like.includes(r.id)).map((r, i) => ({ r, s: score(r), i })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.r.id);
}

/** What to search for, from her words or the card she has. Holiday-neutral until she names one. */
export function queryFor(text: string, dir: string | null, christmas: boolean): string {
  const asked = text.match(/\b(?:for|of)\s+(?:some\s+)?([a-z][a-z ,'-]{3,60}?)\s*(?:on (?:google|pinterest).*)?[.?!]*$/i)?.[1]?.trim();
  if (asked && !/^(inspiration|ideas|my card|our card)$/i.test(asked)) return asked.replace(/^./, (c) => c.toUpperCase());
  const h = christmas ? 'Christmas' : 'holiday';
  const by: Record<string, string> = {
    vintage: 'Vintage holiday photo cards',
    ribbon: `Hand-painted ${h} ribbon stationery`,
    editorial: 'Editorial family holiday cards',
    watercolor: `Nostalgic illustrated ${h} postcards`, storybook: `Nostalgic illustrated ${h} postcards`, traditional: `Nostalgic illustrated ${h} postcards`,
    collage: 'Creative year-in-review photo cards',
    graphic: 'Playful holiday photo cards',
    classic: `Classic holly ${h} cards`, snowy: `Winter landscape ${h} cards`, village: `Snowy village ${h} cards`, botanical: `Watercolor botanical ${h} cards`,
  };
  return (dir && by[dir]) || 'Holiday photo card ideas';
}

export function platformIn(text: string): Platform | null {
  if (/\bpinterest\b/i.test(text)) return 'pinterest';
  if (/\bgoogle( images)?\b/i.test(text)) return 'google';
  return null;
}
