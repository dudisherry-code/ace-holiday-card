/*
  Gift ideas and three invented shops (simulated). Prices and delivery times
  are illustrative, not real offers. Product pictures are drawn in code
  (pages/Shop.tsx); see EFFECTS-ASSETS.md for optional product photos.
*/
export type Interest = 'home' | 'cooking' | 'outdoors' | 'reading' | 'little';
export type Store = { id: string; name: string; domain: string; color: string };
export type Offer = { store: string; price: number; days: number; note?: string };
export type Product = { id: string; name: string; interest: Interest; hue: string; motif: 'throw' | 'board' | 'flask' | 'journal' | 'blanket'; offers: Offer[] };

export const STORES: Store[] = [
  { id: 'hearth', name: 'Hearth & Loom', domain: 'hearthandloom.example', color: '#8a4b2a' },
  { id: 'north', name: 'Northfield Goods', domain: 'northfieldgoods.example', color: '#2f5a45' },
  { id: 'kindred', name: 'Kindred Market', domain: 'kindredmarket.example', color: '#3b4f8a' },
];
export const storeById = (id: string) => STORES.find((x) => x.id === id)!;

export const INTERESTS: { id: Interest; label: string }[] = [
  { id: 'home', label: 'Cozy at home' },
  { id: 'cooking', label: 'Cooking' },
  { id: 'outdoors', label: 'Outdoors' },
  { id: 'reading', label: 'Reading and writing' },
  { id: 'little', label: 'A new baby' },
];

export const PRODUCTS: Product[] = [
  { id: 'throw', name: 'Merino wool throw', interest: 'home', hue: '#b98b6e', motif: 'throw', offers: [{ store: 'hearth', price: 68, days: 3 }, { store: 'north', price: 74, days: 2 }, { store: 'kindred', price: 59, days: 6, note: 'Gift wrap $4' }] },
  { id: 'board', name: 'Olive wood serving board', interest: 'cooking', hue: '#a7834f', motif: 'board', offers: [{ store: 'hearth', price: 42, days: 4 }, { store: 'north', price: 39, days: 3, note: 'Free engraving' }, { store: 'kindred', price: 45, days: 2 }] },
  { id: 'flask', name: 'Insulated trail flask', interest: 'outdoors', hue: '#4f6f7f', motif: 'flask', offers: [{ store: 'hearth', price: 36, days: 5 }, { store: 'north', price: 32, days: 2 }, { store: 'kindred', price: 34, days: 3 }] },
  { id: 'journal', name: 'Linen-bound journal and pen', interest: 'reading', hue: '#7d6a8f', motif: 'journal', offers: [{ store: 'hearth', price: 28, days: 3 }, { store: 'north', price: 31, days: 2, note: 'Gift wrap included' }, { store: 'kindred', price: 24, days: 7 }] },
  { id: 'blanket', name: 'Organic cotton baby blanket', interest: 'little', hue: '#c9a3a8', motif: 'blanket', offers: [{ store: 'hearth', price: 46, days: 3, note: 'Name embroidery' }, { store: 'north', price: 52, days: 2 }, { store: 'kindred', price: 41, days: 5 }] },
];

/** Only when her own contact note says something useful. */
export function interestFromNote(note?: string): Interest | null {
  if (!note) return null;
  if (/baby|born/i.test(note)) return 'little';
  if (/new house|moved/i.test(note)) return 'home';
  return null;
}
