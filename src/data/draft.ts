/* The unfinished card on the Canva page, rebuilt as layers when Ace brings it in. */
import { DEFAULT_ADJUST, type Card } from '../state/session';

export const DRAFT_CARD: Card = {
  photos: [45, null], adjust: DEFAULT_ADJUST, look: 'foldline', frame: null,
  // Her own message, written in Canva (Sherry, Dec 31: worth bringing over, unlike a two-word greeting).
  greeting: 'Merry Christmas! Here’s to a new year as full of adventures as this one', font: 'sans', size: 'M', ink: null, place: 'below',
  signature: 'With love, from all of us',
};
