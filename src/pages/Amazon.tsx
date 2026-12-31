/*
  Amazon (Sherry, Dec 31: real name, simplified page, no Amazon logo or artwork).
  "Shop Now" in Ace opens the product here, with Ask Ace beside it. She reviews
  the order and clicks "Place your order" herself. A prepared, simulated page:
  nothing is bought. Products, images and prices are illustrative.
*/
import { Check, Star } from 'lucide-react';
import { useSession, type Session } from '../state/session';
import { USER } from '../data/contacts';
import { presentById } from '../data/presents';
import { GiftArt } from './GiftArt';
import './pages.css';

type Az = NonNullable<Session['amazon']>;
const money = (n: number) => `$${n.toFixed(2)}`;
export const Stars = ({ r, n }: { r: number; n: number }) => <span className="az-stars" aria-label={`${r} out of 5 stars, ${n.toLocaleString()} ratings`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} aria-hidden="true" className={i <= Math.round(r) ? 'is-on' : ''} />)}<small>{n.toLocaleString()}</small></span>;

export function Amazon() {
  const [s, dispatch] = useSession();
  const az = s.amazon;
  if (!az) return <div className="az"><Top /></div>;
  const set = (x: Partial<Az>) => dispatch({ type: 'patch', patch: { amazon: { ...az, ...x } } });
  const g = presentById(az.pick);
  return (
    <div className="az">
      <Top q={g.short.toLowerCase()} />
      {az.stage === 'item' && (
        <main className="az-detail">
          <p className="az-crumbs">Toys &amp; Games › Building Toys</p>
          <div className="az-detail-body">
            <span className="az-img is-big"><GiftArt art={g.art} size={260} /></span>
            <div>
              <h1>{g.name}</h1>
              <Stars r={g.rating} n={g.reviews} />
              <p className="az-price-line"><b className="az-price">{money(g.price)}</b>{g.was && <s>{money(g.was)}</s>}</p>
              <ul>{g.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
            <aside className="az-buy">
              <b className="az-price">{money(g.price)}</b>
              <small>FREE delivery <b>{g.arrives}</b></small>
              <span className="az-stock">In Stock</span>
              <button type="button" className="az-btn is-yellow">Add to cart</button>
              <button type="button" className="az-btn is-orange" onClick={() => set({ stage: 'checkout' })}>Buy Now</button>
            </aside>
          </div>
        </main>
      )}
      {(az.stage === 'checkout' || az.stage === 'placed') && (
        <main className="az-checkout">
          {az.stage === 'placed' ? (
            <section className="az-placed" aria-live="polite"><Check aria-hidden="true" /><div><h1>Order placed, thank you.</h1><p>{g.name}. Arriving {g.arrives}. Confirmation sent to {USER.email}.</p></div></section>
          ) : (
            <>
              <h1>Review your order</h1>
              <div className="az-co">
                <div className="az-co-main">
                  <section><h2>Shipping to</h2><p>{USER.full}<br />14 Linden Avenue, Portland, OR 97214</p></section>
                  <section><h2>Payment</h2><p>Visa ending in 4821</p></section>
                  <section className="az-co-item"><span className="az-img"><GiftArt art={g.art} size={72} /></span><p><b>{g.name}</b><br />Qty 1 · Gift wrap: No<br /><small>Arrives {g.arrives}</small></p></section>
                </div>
                <aside className="az-buy">
                  <button type="button" className="az-btn is-yellow" onClick={() => set({ stage: 'placed' })}>Place your order</button>
                  <dl><dt>Item</dt><dd>{money(g.price)}</dd><dt>Delivery</dt><dd>FREE</dd><dt>Tax</dt><dd>{money(0)}</dd><dt className="az-total">Order total</dt><dd className="az-total">{money(g.price)}</dd></dl>
                </aside>
              </div>
            </>
          )}
        </main>
      )}
    </div>
  );
}

function Top({ q = '' }: { q?: string }) {
  return <header className="az-top"><span className="az-word">Amazon</span><input className="az-search" value={q} readOnly aria-label="Search Amazon" /><span className="az-acct">Hello, {USER.first}</span></header>;
}
