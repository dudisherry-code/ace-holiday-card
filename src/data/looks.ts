/*
  Card templates. Proposed: built from separate layers (photo, greeting,
  signature, frame) so each changes on its own. Festive color lives here, in
  the cards, never in Ace's interface.
*/
import type { SceneId } from '../card/art';
import type { FrameId } from '../card/frames';
export type LookId = 'santa' | 'classic' | 'cozy' | 'modern' | 'snowy' | 'foldline' | 'editorial' | 'graphic' | 'handwritten' | 'yearbook' | 'painted' | 'scene' | 'wreath' | Exclude<SceneId, 'confetti' | 'globeFront' | 'ribbonFront' | 'postcardFront' | 'wreathFront' | 'wreathBanner'>;
export type FontId = 'script' | 'serif' | 'sans' | 'italic' | 'bold';

export type Look = {
  id: LookId; name: string;
  bg: string; ink: string; accent: string;
  font: FontId;
  accents: string[];   // frame color choices
  scene?: SceneId;     // illustrated looks draw a scene in the margins
  front?: SceneId;     // artwork drawn over the photo's edges (a bow, a glass globe), never over faces
  pad?: [number, number, number]; // margins in cqw: top, sides, bottom (room for the illustration)
  kicker?: string;     // a small line above the greeting, part of the design (no names, no assumptions)
  foil?: boolean;      // gold-foil lettering when she hasn't picked her own text color
  frame?: FrameId;     // a painted frame card (card/frames.ts): square, photo in the frame's window, text beside it
};

export const LOOKS: Record<LookId, Look> = {
  santa: { id: 'santa', name: 'Vintage Santa', bg: '#f5efe2', ink: '#8e1b21', accent: '#b3262d', font: 'script', accents: ['#f5efe2'], frame: 'santa-garland' },
  classic: { id: 'classic', name: 'Classic', bg: '#f5efe2', ink: '#22452e', accent: '#b3262d', font: 'script', accents: ['#f5efe2'], frame: 'classic-green' },
  cozy: { id: 'cozy', name: 'Cozy', bg: '#f6eee2', ink: '#9b2c2c', accent: '#9b2c2c', font: 'serif', accents: ['#f6eee2', '#efe3d0', '#f3e7e4'] },
  modern: { id: 'modern', name: 'Modern', bg: '#ffffff', ink: '#1c1c1c', accent: '#1c1c1c', font: 'sans', accents: ['#ffffff', '#f2f0ee', '#1c1c1c'] },
  snowy: { id: 'snowy', name: 'Snowy', bg: '#eef1f6', ink: '#2b4166', accent: '#c9a15a', font: 'italic', accents: ['#eef1f6'], frame: 'winter-landscape' },
  // The unfinished card's own look, rebuilt from the Canva page.
  // Illustrated looks (proposed): the scene sits in the margins, behind the photo.
  evergreen: { id: 'evergreen', name: 'Evergreen', bg: '#f7f1e6', ink: '#1f3d2b', accent: '#b3262d', font: 'serif', accents: ['#f7f1e6', '#fbf8f2', '#eef0e6'], scene: 'evergreen', pad: [9, 10, 4] },
  village: { id: 'village', name: 'Snowy village', bg: '#1b2440', ink: '#1f2c52', accent: '#f2c46d', font: 'script', accents: ['#1b2440', '#20304f', '#2a2140'], scene: 'village', pad: [7, 6, 8], frame: 'night-village' },
  ornaments: { id: 'ornaments', name: 'Ornaments', bg: '#7a1f2b', ink: '#fbeedd', accent: '#e6c27a', font: 'script', accents: ['#7a1f2b', '#21412f', '#1f2f4f'], scene: 'ornaments', pad: [12, 8, 4] },
  botanical: { id: 'botanical', name: 'Winter botanicals', bg: '#eef2ee', ink: '#2f4a3c', accent: '#a08243', font: 'italic', accents: ['#eef2ee', '#f6f3ec', '#e9eef2'], scene: 'botanical', pad: [9, 10, 4], frame: 'watercolor-foliage' },
  // The five creative directions' own looks (proposed). Each pairs with its own composition.
  editorial: { id: 'editorial', name: 'Modern editorial', bg: '#f3f0ea', ink: '#151515', accent: '#151515', font: 'italic', accents: ['#f3f0ea', '#ffffff', '#e9e4dc'], kicker: 'Season’s greetings · 2026' },
  graphic: { id: 'graphic', name: 'Playful graphic', bg: '#e5432f', ink: '#fff4d1', accent: '#ffd23f', font: 'bold', accents: ['#e5432f', '#1f6f4a', '#2b3a8c'], scene: 'confetti' },
  handwritten: { id: 'handwritten', name: 'Elegant handwritten', bg: '#f2ebdf', ink: '#3b2f28', accent: '#b08d57', font: 'script', accents: ['#f2ebdf', '#f7f3ec', '#e8e2d6'] },
  yearbook: { id: 'yearbook', name: 'Year in review', bg: '#fbf8f2', ink: '#fbf8f2', accent: '#b3362a', font: 'serif', accents: ['#fbf8f2', '#f1ede4', '#1f2a24'], kicker: 'A look back at our year' },
  // Richer directions (December 30). Hand-drawn SVG artwork around her real photo, or a generated version of it.
  postcard: { id: 'postcard', name: 'Vintage postcard', bg: '#efe4cc', ink: '#7a2620', accent: '#b23a2e', font: 'script', accents: ['#efe4cc', '#ece3d3', '#e9e0c8'], scene: 'postcard', front: 'postcardFront', frame: 'vintage-postcard' },
  ribbon: { id: 'ribbon', name: 'Hand-painted ribbon', bg: '#f6efe4', ink: '#7a1f24', accent: '#b3262d', font: 'italic', accents: ['#f6efe4', '#f3ece6', '#eef0e8'], scene: 'ribbon', front: 'ribbonFront', frame: 'ribbon-scallop' },
  globe: { id: 'globe', name: 'Snow globe', bg: '#14223d', ink: '#f6ecd6', accent: '#d9b26a', font: 'script', accents: ['#14223d', '#2a1f3d', '#13302a'], scene: 'globe', front: 'globeFront' },
  // Closest to Ace's own results (screenshots 07, 11): a full pine-and-berry wreath and a ribbon banner.
  wreath: { id: 'wreath', name: 'Festive wreath', bg: '#1b3324', ink: '#9a6b22', accent: '#b3161f', font: 'script', accents: ['#1b3324', '#2a1f1a', '#13261e'], front: 'wreathFront', foil: true },
  painted: { id: 'painted', name: 'Watercolor portrait', bg: '#f2ead9', ink: '#8c2b25', accent: '#8c2b25', font: 'italic', accents: ['#f2ead9', '#f6f1e7', '#ece6da'] },
  scene: { id: 'scene', name: 'Holiday scene', bg: '#1d1410', ink: '#fbf1de', accent: '#e9c27a', font: 'serif', accents: ['#1d1410', '#14202b', '#241a26'] },
  foldline: { id: 'foldline', name: 'Your Canva design', bg: '#fbfaf7', ink: '#b3262d', accent: '#b3262d', font: 'sans', accents: ['#fbfaf7', '#ffffff', '#f4efe6'] },
};

export const PICK_LOOKS: LookId[] = ['classic', 'cozy', 'modern', 'snowy'];
export const ILLUSTRATED_LOOKS: LookId[] = ['evergreen', 'village', 'ornaments', 'botanical'];
/** Looks that only make sense with their own composition (chosen as a direction, not as a look). */
export const DIRECTION_LOOKS: LookId[] = ['santa', 'wreath', 'editorial', 'graphic', 'handwritten', 'yearbook', 'ribbon', 'globe', 'painted', 'scene', 'postcard'];

export const FONTS: Record<FontId, { name: string; family: string; weight: number; style?: 'italic'; upper?: boolean }> = {
  script: { name: 'Script', family: "'Dancing Script', cursive", weight: 600 },
  serif: { name: 'Serif', family: "'Playfair Display', Georgia, serif", weight: 500 },
  sans: { name: 'Clean', family: "'Poppins', system-ui, sans-serif", weight: 500 },
  italic: { name: 'Editorial', family: "'Playfair Display', Georgia, serif", weight: 500, style: 'italic' },
  bold: { name: 'Bold', family: "'Poppins', system-ui, sans-serif", weight: 800, upper: true },
};

/** General greetings only. No names, no specific holiday (CLAUDE.md). */
export const GREETINGS = ['Happy Holidays', 'Warmest wishes', 'Joy to you this season', 'Peace and joy', 'Merry and bright'];

export const INK_CHOICES = ['#f1e2b8', '#ffffff', '#9b2c2c', '#23385a', '#1c1c1c'];
