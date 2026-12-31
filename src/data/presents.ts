/*
  Gift ideas for Rachel's son (Sherry, Dec 31; replaces the gloves). Shown the way
  Ace shows shopping today: a short list and product cards with "Shop Now".
  Product photos supplied by Sherry (Dec 31). Product names are generic, and
  prices, ratings and dates are illustrative. Nothing here talks to Amazon. Disclosed in captions, About and docs.
*/
export type Present = { id: string; name: string; short: string; price: number; was?: number; rating: number; reviews: number; arrives: string; art: 'tiles' | 'plane' | 'mega' | 'car'; points: string[]; why: string };

export const PRESENTS: Present[] = [
  { id: 'tiles', name: 'Magnetic tiles road set, 38 pieces', short: 'Magnetic tiles road set', price: 29.98, rating: 4.7, reviews: 2458, arrives: 'Mon, Jan 4', art: 'tiles',
    points: ['38 tiles with printed roads, signs and ramps', 'Builds cities, garages and towers', 'Ages 3 and up, comes in a storage bag'], why: 'A 38-piece building set: city roads, ramps and towers. Good for open-ended play.' },
  { id: 'plane', name: 'Foam glider planes with launcher, 3 pack', short: 'Foam glider planes, 3 pack', price: 25.99, rating: 4.3, reviews: 8176, arrives: 'Sun, Jan 3', art: 'plane',
    points: ['Three LED foam gliders', 'Catapult launcher', 'Soft foam, for outdoors'], why: 'LED foam gliders with a catapult launcher, for active outdoor fun.' },
  { id: 'mega', name: '5-in-1 voice changer megaphone', short: 'Voice changer megaphone', price: 19.98, was: 24.99, rating: 4.4, reviews: 6720, arrives: 'Mon, Jan 4', art: 'mega',
    points: ['Five voices: robot, alien, ghost and more', 'Rechargeable', 'Colorful lights'], why: 'A rechargeable voice-changing toy with robot, alien and ghost effects.' },
  { id: 'car', name: 'Transforming remote-control robot car', short: 'Transforming robot car', price: 19.99, rating: 4.4, reviews: 1000, arrives: 'Tue, Jan 5', art: 'car',
    points: ['Turns into a robot with one button', '360° stunt spins', 'Rechargeable'], why: 'A remote-control car that turns into a robot and spins.' },
];
export const presentById = (id: string) => PRESENTS.find((p) => p.id === id)!;
export const WHO = ['for family', 'for kids', 'for a partner', 'for friends', 'for colleagues'];
export const NARROW = ['Gifts for toddlers (ages 2–4)', 'Gifts for kids ages 5–7', 'Gifts for kids ages 8–12', 'STEM and science kits'];
