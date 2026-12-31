/*
  A generic, invented shop page (simulated). Ace visits it to compare prices
  and delivery, and can put an item in the cart. It never checks out or pays.
*/
import { useState } from 'react';
import { Check, Gift, Heart, RotateCcw, Search, ShoppingBag, Truck } from 'lucide-react';
import { useSession } from '../state/session';
import { PRODUCTS, storeById } from '../data/gifts';
import './shop.css';

/* Product photos: src/assets/bonus/gift-<id>.(webp|jpg|png), used automatically when present
   (prompts in EFFECTS-ASSETS.md). Until then, a lit studio rendering stands in. */
const PHOTOS = import.meta.glob('../assets/bonus/gift-*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const productPhoto = (id: string) => Object.entries(PHOTOS).find(([k]) => k.includes(`gift-${id}.`))?.[1];

const SHAPES: Record<string, (h: string) => string> = {
  throw: (h) => `<g filter="url(#soft)"><path d="M58 214 q-6 -70 18 -120 q60 -22 150 -8 q22 50 18 128 q-90 20 -186 0z" fill="${h}"/><path d="M58 214 q-6 -70 18 -120 q60 -22 150 -8 q22 50 18 128 q-90 20 -186 0z" fill="url(#shade)"/>
    <path d="M76 98 q8 60 2 116 M110 90 q6 64 2 126 M146 88 q4 66 0 128 M182 90 q4 64 2 126 M214 94 q6 60 4 120" stroke="#000" stroke-opacity=".07" stroke-width="10" fill="none"/>
    <path d="M70 120 q80 -14 166 -4 M66 160 q86 -10 176 0 M64 196 q90 -6 180 2" stroke="#fff" stroke-opacity=".18" stroke-width="3" fill="none"/></g>
    <path d="M66 214 v16 M80 216 v16 M94 217 v16 M108 218 v16 M122 218 v16 M136 218 v16 M150 218 v16 M164 218 v16 M178 218 v16 M192 217 v16 M206 216 v16 M220 215 v16 M234 214 v16" stroke="${h}" stroke-width="3" stroke-linecap="round"/>`,
  board: (h) => `<g filter="url(#soft)"><path d="M54 162 q0 -56 96 -60 q96 4 96 60 q0 40 -96 44 q-96 -4 -96 -44z" fill="${h}"/><path d="M54 162 q0 -56 96 -60 q96 4 96 60 q0 40 -96 44 q-96 -4 -96 -44z" fill="url(#shade)"/>
    <path d="M70 150 q80 -34 160 -4 M66 170 q84 -24 168 2 M80 190 q70 -14 140 0" stroke="#5a3d1e" stroke-opacity=".22" stroke-width="2" fill="none"/><rect x="236" y="148" width="40" height="22" rx="11" fill="${h}"/><circle cx="264" cy="159" r="5" fill="#f4efe8"/></g>`,
  flask: (h) => `<g filter="url(#soft)"><rect x="118" y="78" width="64" height="168" rx="24" fill="${h}"/><rect x="118" y="78" width="64" height="168" rx="24" fill="url(#cyl)"/><rect x="126" y="52" width="48" height="34" rx="8" fill="#2b3439"/><rect x="126" y="52" width="48" height="34" rx="8" fill="url(#cyl)"/><rect x="118" y="132" width="64" height="2" fill="#fff" fill-opacity=".25"/></g>`,
  journal: (h) => `<g filter="url(#soft)"><rect x="82" y="62" width="128" height="176" rx="6" fill="${h}"/><rect x="82" y="62" width="128" height="176" rx="6" fill="url(#shade)"/><rect x="82" y="62" width="16" height="176" fill="#000" fill-opacity=".14"/><rect x="200" y="66" width="6" height="168" fill="#efe7da"/><rect x="128" y="106" width="56" height="28" rx="2" fill="#fff" fill-opacity=".35"/></g>
    <g filter="url(#soft)" transform="rotate(14 236 150)"><rect x="230" y="70" width="10" height="160" rx="5" fill="#26232b"/><rect x="230" y="70" width="10" height="160" rx="5" fill="url(#cyl)"/><rect x="230" y="96" width="10" height="4" fill="#c9a96a"/></g>`,
  blanket: (h) => `<g filter="url(#soft)"><path d="M64 120 q0 -26 30 -28 h112 q30 2 30 28 v74 q0 26 -30 28 h-112 q-30 -2 -30 -28z" fill="${h}"/><path d="M64 120 q0 -26 30 -28 h112 q30 2 30 28 v74 q0 26 -30 28 h-112 q-30 -2 -30 -28z" fill="url(#shade)"/>
    <path d="M64 150 h172 M64 164 h172" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><path d="M80 104 q70 -10 140 0" stroke="#000" stroke-opacity=".06" stroke-width="12" fill="none"/></g>`,
};
/** A lit studio rendering: warm backdrop, soft key light, contact shadow. `view` varies the framing for the thumbnails. */
export function ProductArt({ motif, hue, view = 0 }: { motif: string; hue: string; view?: number }) {
  const tf = ['', 'translate(-60 -50) scale(1.4)', 'translate(30 20) scale(.8)', 'translate(-150 -120) scale(2)'][view] ?? '';
  const defs = `<defs>
    <radialGradient id="bg" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#fbf8f3"/><stop offset=".7" stop-color="#efe8de"/><stop offset="1" stop-color="#e2d8cb"/></radialGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
    <linearGradient id="cyl" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".3" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
    <radialGradient id="floor" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#3b2a1a" stop-opacity=".28"/><stop offset="1" stop-color="#3b2a1a" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#3b2a1a" flood-opacity=".18"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .05 0"/></filter></defs>`;
  const body = `<rect width="300" height="300" fill="url(#bg)"/><rect y="205" width="300" height="95" fill="#000" fill-opacity=".025"/><g transform="${tf}"><ellipse cx="150" cy="240" rx="110" ry="14" fill="url(#floor)"/>${SHAPES[motif]?.(hue) ?? ''}</g><rect width="300" height="300" filter="url(#grain)"/>`;
  return <svg viewBox="0 0 300 300" className="product-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: defs + body }} />;
}

const DETAILS: Record<string, { about: string; specs: [string, string][] }> = {
  throw: { about: 'A soft, breathable throw for the sofa, woven from fine merino and finished with a hand-knotted fringe.', specs: [['Material', '100% merino wool'], ['Size', '130 × 180 cm'], ['Care', 'Dry clean or cool hand wash']] },
  board: { about: 'Cut from a single piece of olive wood, so every board has its own grain. For bread, cheese and sharing.', specs: [['Material', 'Olive wood, food-safe oil'], ['Size', '40 × 22 cm'], ['Care', 'Hand wash, oil now and then']] },
  flask: { about: 'Double-walled stainless steel that keeps drinks hot for hours, with a cap that doubles as a cup.', specs: [['Capacity', '750 ml'], ['Keeps hot', 'Up to 12 hours'], ['Care', 'Hand wash']] },
  journal: { about: 'A lay-flat journal with a linen cover and thick, ink-friendly paper, paired with a brass-trimmed pen.', specs: [['Pages', '192, dotted'], ['Size', 'A5'], ['Includes', 'Refillable pen']] },
  blanket: { about: 'A gentle, breathable blanket in organic cotton, soft enough for a newborn and pre-washed.', specs: [['Material', 'Organic cotton'], ['Size', '80 × 100 cm'], ['Care', 'Machine wash, 30°']] },
};
const arrives = (days: number) => { const d = new Date(); let n = 0; while (n < days) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n++; } return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };

export function Shop() {
  const [s] = useSession();
  const [view, setView] = useState(0);
  const sh = s.shop;
  if (!sh) return null;
  const store = storeById(sh.store);
  const p = PRODUCTS.find((x) => x.id === sh.product)!;
  const o = p.offers.find((x) => x.store === sh.store)!;
  const inCart = sh.cart === sh.store;
  const photo = productPhoto(p.id);
  const det = DETAILS[p.id];
  const views = photo ? [0] : [0, 1, 2, 3];
  return (
    <div className="shop" style={{ ['--shop' as string]: store.color }}>
      <div className="shop-promo">Free delivery over $50 · Easy 30-day returns</div>
      <header className="shop-top">
        <b className="shop-logo">{store.name}</b>
        <span className="shop-search"><Search aria-hidden="true" /> {p.name}</span>
        <span className="shop-icons"><Heart aria-hidden="true" /><span className="shop-bag"><ShoppingBag aria-hidden="true" />{inCart ? <i>1</i> : null}</span></span>
      </header>
      <nav className="shop-nav" aria-label={`${store.name} departments`}>{['New', 'Gifts', 'Home', 'Kitchen', 'Outdoors', 'Stationery', 'Baby'].map((x) => <span key={x} className={x === 'Gifts' ? 'is-on' : ''}>{x}</span>)}</nav>
      <main className="shop-main">
        <section className="shop-gallery" aria-label="Product images">
          <div className="shop-hero">{photo ? <img src={photo} alt={p.name} /> : <ProductArt motif={p.motif} hue={p.hue} view={view} />}</div>
          {views.length > 1 && (
            <div className="shop-thumbs">{views.map((v) => <button key={v} type="button" aria-label={`View ${v + 1}`} aria-pressed={view === v} className={view === v ? 'is-on' : ''} onClick={() => setView(v)}><ProductArt motif={p.motif} hue={p.hue} view={v} /></button>)}</div>
          )}
        </section>
        <section className="shop-info">
          <p className="shop-crumb">Home / Gifts / {p.name}</p>
          <h1>{p.name}</h1>
          <p className="shop-price">${o.price}.00</p>
          <div className="shop-swatch"><span>Color</span><i style={{ background: p.hue }} aria-label="Shown color" /></div>
          <div className="shop-buy">
            <span className="shop-qty" aria-label="Quantity 1">− <b>1</b> +</span>
            <button type="button" className={`shop-add${inCart ? ' is-in' : ''}`} disabled>{inCart ? <><Check aria-hidden="true" /> In your cart</> : 'Add to cart'}</button>
          </div>
          {inCart && <p className="shop-cart-note">Ace stopped here. Checkout and payment are yours.</p>}
          <ul className="shop-perks">
            <li><Truck aria-hidden="true" /> <span><b>Arrives by {arrives(o.days)}</b> · {o.days} business day{o.days === 1 ? '' : 's'}</span></li>
            {o.note && <li><Gift aria-hidden="true" /> <span>{o.note}</span></li>}
            <li><RotateCcw aria-hidden="true" /> <span>Free returns within 30 days</span></li>
          </ul>
          <div className="shop-about">
            <h2>About this item</h2>
            <p>{det.about}</p>
            <dl>{det.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        </section>
      </main>
      {sh.visiting && <div className="shop-ace" role="status"><span className="shop-ace-dot" aria-hidden="true" /> Ace is reading this page: price and delivery</div>}
    </div>
  );
}
