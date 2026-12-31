/*
  Follow-ups after the card (proposed; ordering and suppliers are SIMULATED).
  - Discovery: one moment after everything is sent, plus a carry-over on the
    next homepage. Never during the card flow's decisions.
  - Photo book: chapters from her own photos (true groupings), a preview,
    and printers to compare. Invented printers, nothing is ordered.
  - Ornament: a preview and suppliers to compare. Invented suppliers.
  - Year in review video: really rendered in the browser from her photos,
    and really downloadable (WebM via MediaRecorder).
  - Gift list, dinner and a yearly reminder: lightweight starts.
  The book and ornament images are pre-generated concept mockups.
*/
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CalendarClock, Check, ChevronLeft, ChevronRight, Download, ExternalLink, Gift, Pause, Pencil, Play, Send, Sparkle, UtensilsCrossed, Video, Wand2, Type, PencilLine, Image as ImageIcon, ShoppingBag, GraduationCap, UserSearch } from 'lucide-react';
import { Button } from '../ui/primitives';
import { useSession, type Session } from '../state/session';
import { useAce } from '../flow/ace';
import { photoById } from '../data/photos';
import { allPhotos } from './create';
import type { BonusId } from '../flow/commands';
import { APP_NAME, CONTACTS, type Channel } from '../data/contacts';
import { INTERESTS, PRODUCTS, STORES, storeById, type Interest } from '../data/gifts';
import { ProductArt, productPhoto } from '../pages/Shop';
import { CardView } from '../card/CardView';
import { Presents } from './presents';
import bookImg from '../assets/bonus/photo-book.webp';
import ornamentImg from '../assets/bonus/ornament.webp';

export const BONUS: Record<BonusId, { title: string; detail: string; icon: typeof Gift; img?: string }> = {
  book: { title: 'A photo book of your year', detail: 'Your photos, arranged into chapters, ready to print', icon: BookOpen, img: bookImg },
  ornament: { title: 'A personalized ornament', detail: 'Your card photo on a keepsake ornament', icon: Sparkle, img: ornamentImg },
  video: { title: 'Create a year-in-review video', detail: 'Your photos from this year, as a short video to share', icon: Video },
  present: { title: 'A present for the kids', detail: 'Ideas you can shop on Amazon', icon: ShoppingBag },
  shopping: { title: 'Gifts for the family', detail: 'Ideas for anyone you name, compared across shops', icon: Gift },
  dinner: { title: 'Plan a holiday dinner', detail: 'Recipes, a menu and a shopping list', icon: UtensilsCrossed },
  reminder: { title: 'Remind me every year', detail: 'Start next year’s cards early', icon: CalendarClock },
};

/** Chapters from what is actually in her photos. */
const CHAPTERS: [string, number[]][] = [
  ['Celebrations', [38, 41]], ['At home', [35, 39, 43]], ['Summer days', [36, 37, 42, 45, 47]], ['Trips and snow', [40, 44, 46]],
];
export const chaptersFor = (s: Session) => { const av = allPhotos(s); return CHAPTERS.map(([t, ids]) => [t, ids.filter((id) => av.includes(id))] as const).filter(([, ids]) => ids.length); };

type Offer = { id: string; name: string; what: string; price: string; days: string; note: string };
const PRINTERS: Offer[] = [
  { id: 'paperleaf', name: 'Paperleaf', what: 'Hardcover, 24 pages, 8 × 10 in', price: '$39', days: '5–7 days', note: 'Lay-flat pages' },
  { id: 'bindery', name: 'Bindery & Co.', what: 'Linen cover, 24 pages, 10 × 10 in', price: '$54', days: '7–9 days', note: 'Premium paper' },
  { id: 'snapbook', name: 'Snapbook', what: 'Softcover, 20 pages, 8 × 8 in', price: '$22', days: '3–4 days', note: 'Fastest delivery' },
];
const MAKERS: Offer[] = [
  { id: 'glassworks', name: 'Northglass', what: 'Glass bauble, 3 in, your photo inside', price: '$24', days: '4–6 days', note: 'Gift box included' },
  { id: 'woodcut', name: 'Timber & Twine', what: 'Wooden disc, printed photo, 3.5 in', price: '$16', days: '3–5 days', note: 'Engraved year on the back' },
  { id: 'porcelain', name: 'Kiln House', what: 'Porcelain, 3 in, gold rim', price: '$32', days: '8–10 days', note: 'Handmade' },
];

/** After everything is sent: one quiet moment with three follow-ups and a few small starts. */
export function DiscoveryMoment() {
  const [s] = useSession();
  if (allPhotos(s).length < 2) return null;
  return <div className="msg-ace discover-moment" role="region" aria-label="More from your family photos"><DiscoverCarousel ids={PHOTO_IDEAS} title="More from your family photos" /></div>;
}

// The tasks Ace can help with next, in this order. Photo ideas need her photos.
const DISCOVER: BonusId[] = ['book', 'ornament', 'video', 'shopping', 'dinner', 'reminder'];
// After sharing: only what reuses the photos she already gave. Seasonal tasks wait for the next homepage visit.
const PHOTO_IDEAS: BonusId[] = ['book', 'video', 'ornament'];
const SEASONAL: BonusId[] = ['shopping', 'dinner', 'reminder'];
void SEASONAL;
const NEXT: { id: BonusId; title: string }[] = [
  { id: 'dinner', title: 'Plan a New Year’s Eve dinner' },
  { id: 'reminder', title: 'Remind me to start next year’s cards in November' },
  { id: 'book', title: 'Make a photo book of our year' },
  { id: 'shopping', title: 'Find gifts for the family' },
  { id: 'ornament', title: 'Turn our card photo into an ornament' },
];
const TINT: Partial<Record<BonusId, string>> = { shopping: '#f3e4d8', dinner: '#e6eddc', reminder: '#e4e6f3' };

/** "Discover more with Ace": a carousel of tasks she hasn't started yet. Shown when a task ends. */
export function DiscoverCarousel({ ids = DISCOVER, title = 'Discover more with Ace' }: { ids?: BonusId[]; title?: string }) {
  const [s] = useSession();
  const ace = useAce();
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<{ start: boolean; end: boolean }>({ start: true, end: false });
  const started = new Set(s.messages.flatMap((m) => (m.kind === 'bonus' ? [m.bonus] : [])));
  if (s.scheduled.some((t) => t.id === 'cards-next-year')) started.add('reminder');
  const photos = allPhotos(s).length > 1;
  // Started tasks keep their place, marked "Started": the row doesn't jump, and a tap goes back to that task.
  const items = ids.filter((id) => photos || !['book', 'ornament', 'video'].includes(id));
  const aliveDone = s.messages.some((m) => m.kind === 'animated' || m.kind === 'animating');
  const card = s.approved ?? s.card;
  const goTo = (sel: string) => { const all = document.querySelectorAll(sel); all[all.length - 1]?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const update = () => { const t = track.current; if (t) setEdge({ start: t.scrollLeft < 4, end: t.scrollLeft + t.clientWidth > t.scrollWidth - 4 }); };
  useEffect(update, [items.length]);
  if (!items.length && !card) return null;
  const page = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <section className="carousel" aria-labelledby="disc-h">
      <header className="carousel-head">
        <h3 id="disc-h">{title}</h3>
        <span className="carousel-nav" hidden={edge.start && edge.end}>
          <button type="button" aria-label="Previous" disabled={edge.start} onClick={() => page(-1)}><ChevronLeft /></button>
          <button type="button" aria-label="Next" disabled={edge.end} onClick={() => page(1)}><ChevronRight /></button>
        </span>
      </header>
      <div className="carousel-track" ref={track} onScroll={update}>
        {card && ids === PHOTO_IDEAS && (
          <button type="button" className={`discover-tile${aliveDone ? ' is-started' : ''}`} onClick={() => (aliveDone ? goTo('.animated-result') : ace.animate())}>
            <span className="discover-card" aria-hidden="true"><CardView card={card} width="100cqw" /><Wand2 /></span>
            {aliveDone && <span className="discover-started">Started</span>}
            <b>Bring your card to life</b><small>Gentle motion or snowfall, as a short video</small>
          </button>
        )}
        {items.map((id) => {
          const b = BONUS[id]; const I = b.icon; const on = started.has(id);
          return (
            <button key={id} type="button" className={`discover-tile${on ? ' is-started' : ''}`} onClick={() => (on ? goTo(`[data-bonus="${id}"] > *`) : ace.bonus(id))}>
              {on && <span className="discover-started">Started</span>}
              {b.img ? <img src={b.img} alt="" /> : id === 'video' ? <VideoPoster /> : id === 'shopping' ? <span className="discover-gifts" aria-hidden="true">{(['throw', 'journal', 'flask'] as const).map((m) => { const pr = PRODUCTS.find((x) => x.motif === m)!; const ph = productPhoto(pr.id); return ph ? <img key={m} src={ph} alt="" /> : <ProductArt key={m} motif={m} hue={pr.hue} />; })}</span> : <span className="discover-icon" style={{ background: TINT[id] }} aria-hidden="true"><I /></span>}
              <b>{b.title}</b><small>{b.detail}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function VideoPoster() {
  const [s] = useSession();
  const ids = allPhotos(s).slice(0, 4);
  return <span className="video-poster" aria-hidden="true">{ids.map((id) => <img key={id} src={photoById(id).src} alt="" />)}<Play /></span>;
}

export function BonusMessage({ id }: { id: BonusId }) {
  return <div data-bonus={id} className="bonus-anchor"><BonusBody id={id} /></div>;
}
function BonusBody({ id }: { id: BonusId }) {
  if (id === 'book') return <PhotoBook />;
  if (id === 'ornament') return <Ornament />;
  if (id === 'video') return <YearVideo />;
  if (id === 'shopping') return <Gifts />;
  if (id === 'dinner') return <Dinner />;
  if (id === 'present') return <Presents />;
  return <Yearly />;
}

function Compare({ offers, kind, onDone }: { offers: Offer[]; kind: string; onDone: (o: Offer) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const o = offers.find((x) => x.id === pick);
  return (
    <>
      <p className="muted">I compared a few {kind} that ship to you:</p>
      <div className="offers" role="radiogroup" aria-label={`Compare ${kind}`}>
        {offers.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={pick === x.id} className={`offer${pick === x.id ? ' is-on' : ''}`} onClick={() => { setPick(x.id); setConfirm(false); }}>
            <b>{x.name}</b><span>{x.what}</span><span className="offer-meta">{x.price} · {x.days}</span><small>{x.note}</small>
          </button>
        ))}
      </div>
      {o && !confirm && <div className="row-actions"><Button variant="primary" onClick={() => setConfirm(true)}>Prepare my order at {o.name}</Button></div>}
      {o && confirm && (
        <div className="confirm-box" role="alertdialog" aria-labelledby="cf-h">
          <p id="cf-h"><b>Open {o.name} with your order ready?</b> I’ll add it to your cart with your photos. You review, pay and place the order there. Nothing is ordered from here.</p>
          <div className="row-actions"><Button variant="primary" icon={<ExternalLink />} onClick={() => onDone(o)}>Prepare cart</Button><Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button></div>
        </div>
      )}
    </>
  );
}

function Prepared({ o, what }: { o: Offer; what: string }) {
  return <><p className="ok"><Check aria-hidden="true" /> {what} is in your cart at {o.name}, {o.price}. Nothing has been ordered. You can review and pay there whenever you like.</p><NextTask /></>;
}

export function NextTask() { return null; }

function PhotoBook() {
  const [s] = useSession();
  const ch = chaptersFor(s);
  const [done, setDone] = useState<Offer | null>(null);
  const count = ch.reduce((n, [, ids]) => n + ids.length, 0);
  return (
    <div className="msg-ace bonus">
      <p>Here’s a photo book of your year: {count} photos in {ch.length} chapters, with your holiday card as the cover.</p>
      <div className="bonus-hero"><img src={bookImg} alt="Concept of a printed photo book with family photos" /></div>
      <div className="chapters">
        {ch.map(([t, ids]) => (
          <section key={t} className="chapter"><h3>{t}</h3><div>{ids.map((id) => <img key={id} src={photoById(id).src} alt={photoById(id).alt} title={photoById(id).alt} />)}</div></section>
        ))}
      </div>
      {done ? <Prepared o={done} what="Your photo book" /> : <Compare offers={PRINTERS} kind="photo book printers" onDone={setDone} />}
    </div>
  );
}

function Ornament() {
  const [s] = useSession();
  const card = s.approved ?? s.card;
  const photo = card?.photos.find((p) => p != null) ?? allPhotos(s)[0];
  const [done, setDone] = useState<Offer | null>(null);
  return (
    <div className="msg-ace bonus">
      <p>An ornament with {photo != null ? `your ${photoById(photo).alt.toLowerCase()} photo` : 'your card photo'} and this year on the back.</p>
      <div className="bonus-hero is-pair">
        <img src={ornamentImg} alt="Concept of a glass ornament with a family photo" />
        {photo != null && <figure><img src={photoById(photo).src} alt={photoById(photo).alt} /><figcaption>The photo I’d use</figcaption></figure>}
      </div>
      {done ? <Prepared o={done} what="Your ornament" /> : <Compare offers={MAKERS} kind="ornament makers" onDone={setDone} />}
    </div>
  );
}

/* ---------- Year in review video: rendered on a canvas, recorded as WebM ---------- */
const W = 960, H = 540;
const PACE = { slower: 3, standard: 2, faster: 1.4 } as const;
type Pace = keyof typeof PACE;
function drawFrame(x: CanvasRenderingContext2D, imgs: HTMLImageElement[], t: number, title: string, PER = 2) {
  x.fillStyle = '#141414'; x.fillRect(0, 0, W, H);
  if (t < 1.6) {
    x.fillStyle = '#f6ecd6'; x.textAlign = 'center'; x.globalAlpha = Math.min(1, t / 0.6);
    x.font = '400 54px "Playfair Display", serif'; x.fillText(title, W / 2, H / 2);
    x.font = '400 18px Poppins, sans-serif'; x.fillText('OUR YEAR', W / 2, H / 2 - 64); x.globalAlpha = 1;
    return;
  }
  const tt = t - 1.6, i = Math.floor(tt / PER) % imgs.length, p = (tt % PER) / PER;
  const draw = (img: HTMLImageElement, k: number, a: number) => {
    const sc = Math.max(W / img.naturalWidth, H / img.naturalHeight) * (1.04 + 0.08 * k);
    const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    x.globalAlpha = a; x.drawImage(img, (W - dw) / 2 + (i % 2 ? -1 : 1) * 20 * k, (H - dh) / 2, dw, dh); x.globalAlpha = 1;
  };
  draw(imgs[i], p, 1);
  if (p > 0.8) draw(imgs[(i + 1) % imgs.length], 0, (p - 0.8) / 0.2);
}

function YearVideo() {
  const [s] = useSession();
  const pool = allPhotos(s);
  // Her edits: which photos, the opening words and the pace. Ace starts with up to 10 photos.
  const [chosen, setChosen] = useState<number[]>(() => pool.slice(0, 10));
  const [pace, setPace] = useState<Pace>('standard');
  const [edit, setEdit] = useState(false);
  const [sharing, setSharing] = useState(false);
  const PER = PACE[pace];
  const key = pool.filter((id) => chosen.includes(id)).join(',');
  const ids = useMemo(() => (key ? key.split(',').map(Number) : []), [key]);
  const ref = useRef<HTMLCanvasElement>(null);
  const [imgs, setImgs] = useState<HTMLImageElement[]>([]);
  const [playing, setPlaying] = useState(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [rec, setRec] = useState<'idle' | 'busy' | 'done'>('idle');
  // The video opens with the first sentence of her greeting (a long message doesn't fit a title).
  const [title, setTitle] = useState(((s.approved ?? s.card)?.greeting ?? 'Happy Holidays').split(/(?<=[!.])\s/)[0].slice(0, 40));
  const total = 1.6 + ids.length * PER;

  useEffect(() => {
    let live = true;
    Promise.all(ids.map((id) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(i); i.src = photoById(id).src; }))).then((l) => live && setImgs(l.filter((i) => i.naturalWidth)));
    return () => { live = false; };
  }, [ids]);
  useEffect(() => {
    const c = ref.current; if (!c || !imgs.length) return;
    const x = c.getContext('2d')!;
    let raf = 0; const t0 = performance.now();
    const loop = (now: number) => { drawFrame(x, imgs, ((now - t0) / 1000) % total, title, PER); if (playing) raf = requestAnimationFrame(loop); };
    if (playing) raf = requestAnimationFrame(loop); else drawFrame(x, imgs, 2.6, title, PER);
    return () => cancelAnimationFrame(raf);
  }, [imgs, playing, title, total, PER]);

  const download = async () => {
    if (!imgs.length || rec === 'busy') return;
    setRec('busy');
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d')!;
    const stream = c.captureStream(30);
    const type = ['video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
    const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const finished = new Promise((res) => (r.onstop = res));
    r.start();
    const t0 = performance.now();
    await new Promise<void>((res) => { const step = () => { const t = (performance.now() - t0) / 1000; drawFrame(x, imgs, Math.min(t, total), title, PER); if (t < total) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    r.stop(); await finished;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })); a.download = 'our-year.webm'; a.click();
    setRec('done');
  };

  return (
    <div className="msg-ace bonus">
      <p>A {Math.round(total)}-second year in review from {ids.length} of your photos, opening with “{title}”.</p>
      <div className="video-wrap">
        <canvas ref={ref} width={W} height={H} aria-label="Year in review video preview" />
        <button type="button" className="video-play" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}</button>
      </div>
      <div className="row-actions">
        <Button icon={<Pencil />} aria-expanded={edit} onClick={() => { setEdit(!edit); setSharing(false); }}>Edit</Button>
        <Button icon={<Send />} aria-expanded={sharing} onClick={() => { setSharing(!sharing); setEdit(false); }}>Share</Button>
        <Button icon={<Download />} onClick={download} disabled={rec === 'busy' || ids.length < 2}>{rec === 'busy' ? 'Making your video…' : 'Download'}</Button>
      </div>
      {edit && (
        <div className="video-edit" role="group" aria-label="Edit the video">
          <label className="video-field"><span>Opening words</span><input value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} /></label>
          <div className="video-field"><span id="pace-l">Pace</span>
            <div className="seg" role="radiogroup" aria-labelledby="pace-l">{(Object.keys(PACE) as Pace[]).map((k) => <button key={k} type="button" role="radio" aria-checked={pace === k} className={pace === k ? 'is-on' : ''} onClick={() => setPace(k)}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div>
          </div>
          <div className="video-field"><span>Photos <small>{ids.length} of {pool.length}</small></span>
            <div className="video-strip">{pool.map((id) => { const on = chosen.includes(id); return (
              <button key={id} type="button" role="checkbox" aria-checked={on} aria-label={photoById(id).alt} className={`video-thumb${on ? ' is-on' : ''}`} disabled={on && ids.length <= 2} onClick={() => setChosen(on ? chosen.filter((x) => x !== id) : [...chosen, id])}>
                <img src={photoById(id).src} alt="" />{on && <Check aria-hidden="true" />}
              </button>); })}</div>
          </div>
        </div>
      )}
      {(sharing || !!s.compose.videoSent) && <VideoShare seconds={Math.round(total)} />}
      {rec === 'done' && <p className="ok"><Check aria-hidden="true" /> Saved our-year.webm to Downloads.</p>}
    </div>
  );
}

/* ---------- Lightweight starts ---------- */
function Gifts() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const g = s.gift ?? { who: null, name: '', interest: null, pick: null };
  const setG = (x: Partial<typeof g>) => dispatch({ type: 'patch', patch: { gift: { ...g, ...x } } });
  const who = g.who, typed = g.who ? '' : g.name, pick = g.pick;
  // Ace doesn't know who her family is (her closest people may not be on any list), so it offers
  // relationships, not names, and she can type anyone (Sherry, Dec 30).
  const RELATIONS = ['Mom', 'Dad', 'Grandma', 'Grandpa', 'My partner', 'A friend'];
  const person = who ? CONTACTS.find((c) => c.id === who) : null;
  const name = person ? person.first : /^(my|a) /i.test(typed.trim()) ? typed.trim().replace(/^my /i, 'your ').replace(/^A /, 'a ') : typed.trim();
  const noted: Interest | null = null;
  const want = (g.interest as Interest | null) ?? noted;
  const product = want ? PRODUCTS.find((x) => x.interest === want)! : null;
  const started = !!product && !!name;
  useEffect(() => { if (started && product) ace.compareShops(product.id); }, [started, product, ace]);
  const visited = s.shop?.product === product?.id ? s.shop?.visited ?? [] : [];
  const setTyped = (v: string) => setG({ who: null, name: v });
  const setInterest = (v: Interest) => setG({ interest: v });
  const setPick = (v: string) => setG({ pick: v });
  const done = product && visited.length === STORES.length;
  const cheapest = product ? Math.min(...product.offers.map((o) => o.price)) : 0;
  const fastest = product ? Math.min(...product.offers.map((o) => o.days)) : 0;
  const cartAt = s.shop?.cart;
  return (
    <div className="msg-ace bonus">
      {!who && !typed && (
        <>
          <p>Who are you shopping for? Pick one, or tell me what you have in mind.</p>
          <div className="pills">{RELATIONS.map((r) => <button key={r} type="button" className="pill" onClick={() => setTyped(r)}>{r}</button>)}</div>
          <form className="mini-list" onSubmit={(e) => { e.preventDefault(); const v = (e.currentTarget.elements.namedItem('gift-who') as HTMLInputElement).value.trim(); if (v) setTyped(v); }}>
            <input name="gift-who" placeholder="Or someone else, like my brother" aria-label="Who the gift is for" />
            <Button type="submit">Next</Button>
          </form>
        </>
      )}
      {(who || typed) && !want && (
        <>
          <p>What does {name} enjoy? I’ll look for one good gift and compare it across shops.</p>
          <div className="pills">{INTERESTS.map((x) => <button key={x.id} type="button" className="pill" onClick={() => setInterest(x.id)}>{x.label}</button>)}</div>
        </>
      )}
      {product && (
        <>
          <p>{noted && person ? `Your note says “${person.note}”, so ` : ''}{noted ? 'a' : 'A'} {product.name.toLowerCase()} for {name}. {done ? 'Here’s how the three shops compare.' : 'Checking three shops in a tab…'}</p>
          <ul className="shop-progress" aria-live="polite">
            {STORES.map((st) => (
              <li key={st.id} className={visited.includes(st.id) ? 'is-done' : s.shop?.store === st.id && s.shop?.visiting ? 'is-now' : ''}>
                {visited.includes(st.id) ? <Check aria-hidden="true" /> : <span className="dot" aria-hidden="true" />}{st.name}
              </li>
            ))}
            {!done && <li><button type="button" className="link" onClick={() => dispatch({ type: 'patch', patch: { tab: 'shop' } })}>Watch in the tab</button></li>}
          </ul>
        </>
      )}
      {done && product && (
        <>
          <div className="gift-compare" role="radiogroup" aria-label="Compare shops">
            {productPhoto(product.id) ? <img className="product-art" src={productPhoto(product.id)} alt="" /> : <ProductArt motif={product.motif} hue={product.hue} />}
            <div className="gift-rows">
              {product.offers.map((o) => (
                <button key={o.store} type="button" role="radio" aria-checked={pick === o.store} className={`gift-row${pick === o.store ? ' is-on' : ''}`} onClick={() => setPick(o.store)}>
                  <b>{storeById(o.store).name}</b>
                  <span>${o.price}{o.price === cheapest && <em>Lowest price</em>}</span>
                  <span>{o.days} days{o.days === fastest && <em>Fastest</em>}</span>
                  <small>{o.note ?? ''}</small>
                </button>
              ))}
            </div>
          </div>
          {pick && !cartAt && <div className="row-actions"><Button variant="primary" onClick={() => dispatch({ type: 'patch', patch: { tab: 'shop', shop: { store: pick, product: product.id, visiting: false, cart: pick, visited } } })}>Add to cart at {storeById(pick).name}</Button></div>}
          {cartAt && <p className="ok"><Check aria-hidden="true" /> It’s in your cart at {storeById(cartAt).name}. I stopped before checkout, so payment is yours. <button type="button" className="link" onClick={() => dispatch({ type: 'patch', patch: { tab: 'shop' } })}>Open the tab</button></p>}
          {cartAt && <NextTask />}
        </>
      )}
    </div>
  );
}

const MENUS: Record<string, { dishes: string[]; shop: string[] }> = {
  'Cozy and simple': { dishes: ['Roast chicken with lemon and herbs', 'Crispy potatoes', 'Green salad', 'Apple crumble'], shop: ['Whole chicken', 'Lemons', 'Fresh thyme', 'Potatoes', 'Salad greens', 'Apples', 'Oats', 'Butter'] },
  'Festive feast': { dishes: ['Baked salmon with dill', 'Roasted root vegetables', 'Wild rice with cranberries', 'Chocolate yule log'], shop: ['Salmon fillet', 'Dill', 'Carrots and parsnips', 'Wild rice', 'Dried cranberries', 'Dark chocolate', 'Cream', 'Eggs'] },
  'Vegetarian': { dishes: ['Butternut squash lasagna', 'Garlic bread', 'Winter slaw', 'Gingerbread cake'], shop: ['Butternut squash', 'Lasagna sheets', 'Ricotta', 'Baguette', 'Garlic', 'Red cabbage', 'Ginger', 'Molasses'] },
};
const RECIPE_SITES = ['Simmer & Sage', 'The Weeknight Table', 'Crumb Journal']; // invented recipe sites
function Dinner() {
  const [m, setM] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const menu = m ? MENUS[m] : null;
  return (
    <div className="msg-ace bonus">
      <p>What kind of dinner are you planning? I’ll pull recipes from a few cooking sites into one menu and one shopping list.</p>
      <div className="pills">{Object.keys(MENUS).map((k) => <button key={k} type="button" className={`pill${m === k ? ' is-on' : ''}`} aria-pressed={m === k} onClick={() => { setM(k); setCopied(false); }}>{k}</button>)}</div>
      {menu && (
        <div className="menu-cols">
          <section><h3>Menu</h3><ul>{menu.dishes.map((d, i) => <li key={d}>{d}<small className="recipe-src">Recipe from {RECIPE_SITES[i % RECIPE_SITES.length]}</small></li>)}</ul></section>
          <section><h3>Shopping list</h3><ul>{menu.shop.map((d) => <li key={d}>{d}</li>)}</ul></section>
        </div>
      )}
      {menu && <div className="row-actions"><Button onClick={() => { navigator.clipboard?.writeText(menu.shop.join('\n')).catch(() => {}); setCopied(true); }}>{copied ? 'Copied' : 'Copy shopping list'}</Button></div>}
      {menu && <NextTask />}
    </div>
  );
}

function Yearly() {
  const [s, dispatch] = useSession();
  const set = s.scheduled.find((t) => t.id === 'cards-next-year');
  const y = new Date().getMonth() === 0 ? new Date().getFullYear() : new Date().getFullYear() + 1;
  if (set) return <div className="msg-ace"><p className="ok"><Check aria-hidden="true" /> You’re set: a reminder on December 1{set.repeat === 'yearly' ? ', every year' : ''}. It’s in Scheduled.</p><div className="row-actions"><Button size="sm" icon={<CalendarClock />} onClick={() => dispatch({ type: 'patch', patch: { aceView: 'scheduled', canvasOpen: false } })}>Open Scheduled</Button></div><NextTask /></div>;
  return (
    <div className="msg-ace bonus">
      <p>I’ll remind you on December 1 every year, with this year’s card and your list, so next year starts from here.</p>
      <div className="row-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'patch', patch: { scheduled: [...s.scheduled, { id: 'cards-next-year', title: 'Create your holiday cards', date: `${y}-12-01`, repeat: 'yearly', paused: false, note: 'With this year’s card and your Holiday cards list' }], discovery: { ...s.discovery, reminder: 'used' } } })}>Remind me every year</Button>
      </div>
    </div>
  );
}

/** Next homepage: picks up where she left off. */
/** Ace's homepage entries, as in Ace, under the composer. Each one starts a request she finishes. */
const ENTRIES: { label: string; icon: typeof Gift; start: string }[] = [
  { label: 'Write', icon: Type, start: 'Help me write ' },
  { label: 'Plan', icon: PencilLine, start: 'Help me plan ' },
  { label: 'Generate', icon: ImageIcon, start: 'Create an image of ' },
  { label: 'Shop', icon: ShoppingBag, start: 'Help me shop for ' },
  { label: 'Learn', icon: GraduationCap, start: 'Teach me about ' },
  { label: 'Search', icon: UserSearch, start: 'Search for ' },
];

/** Seasonal tasks she hasn't started, once the card is shared. Offered as typing suggestions in the homepage composer. */
export function useSeasonal() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const done = s.messages.some((m) => m.kind === 'done');
  const started = new Set(s.messages.flatMap((m) => (m.kind === 'bonus' ? [m.bonus] : [])));
  if (s.scheduled.some((t) => t.id === 'cards-next-year')) started.add('reminder');
  // A present counts as gift shopping: never suggest what she already did (audit, Dec 31).
  if (started.has('present')) started.add('shopping');
  // After the card: what's timely today (New Year's Eve) and what reuses her year, in her words.
  const items = done ? NEXT.filter((n) => !started.has(n.id)).slice(0, 4) : [];
  return { done, items, go: (id: BonusId) => { dispatch({ type: 'openChat' }); ace.bonus(id); } };
}

/** Ace's homepage entries, under the composer, as in Ace. */
export function CarryOver() {
  const [, dispatch] = useSession();
  const start = (t: string) => { dispatch({ type: 'draft', text: t }); requestAnimationFrame(() => { const el = document.querySelector<HTMLTextAreaElement>('.home .composer textarea'); el?.focus(); el?.setSelectionRange(t.length, t.length); }); };
  return (
    <div className="carry" role="group" aria-label="Start with">
      {ENTRIES.map((e) => { const I = e.icon; return <button key={e.label} type="button" className="carry-tile" onClick={() => start(e.start)}><I aria-hidden="true" />{e.label}</button>; })}
    </div>
  );
}

/** Share the video the same way as the card: pick the app, add a line, and choose who gets it there. */
function VideoShare({ seconds }: { seconds: number }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const [msg, setMsg] = useState('');
  const idea = `Our year, in ${seconds} seconds`;
  // After it's out, the next useful thing for the season, as taps. Nothing starts until she picks one.
  if (s.compose.videoSent) return (
    <>
      <p className="ok"><Check aria-hidden="true" /> {s.compose.videoSent}.</p>
      {!s.messages.some((m) => m.kind === 'bonus' && (m.bonus === 'shopping' || m.bonus === 'present')) && (
        <div className="suggest-pills" role="region" aria-label="What next">
          <p className="q-label"><span>Anything else for the holidays?</span></p>
          <div className="pills">
            <button type="button" className="pill" onClick={() => ace.bonus('present')}>Help me find gifts</button>
            <button type="button" className="pill" onClick={() => ace.bonus('dinner')}>Plan a holiday dinner</button>
          </div>
        </div>
      )}
    </>
  );
  return (
    <div className="question video-share" role="group" aria-labelledby="vs-h">
      <div className="question-head"><h3 id="vs-h">Where should it go?</h3><span>{seconds} seconds · our-year.webm</span></div>
      <label className="people-msg"><span>Message <small>(optional)</small></span>
        <span className="people-msg-box">
          <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={idea} onKeyDown={(e) => { if (e.key === 'Tab' && !msg && !e.shiftKey) { e.preventDefault(); setMsg(idea); } }} />
          {!msg && <button type="button" className="people-msg-use" onClick={() => setMsg(idea)}><kbd>Tab</kbd> to use</button>}
        </span>
      </label>
      <div className="row-actions">
        <Button icon={<ExternalLink />} onClick={() => dispatch({ type: 'patch', patch: { tab: 'fb', askAce: 'fb', fb: { text: msg.trim() || idea, audience: 'Friends', posted: false } } })}>Post on Facebook</Button>
        {(['whatsapp', 'imessage', 'email'] as Channel[]).map((ch) => <Button key={ch} icon={<ExternalLink />} onClick={() => ace.openIn(ch, { message: msg.trim(), subject: 'Our year', attach: 'video' })}>Open in {ch === 'email' ? 'Gmail' : APP_NAME[ch]}</Button>)}
      </div>
      <p className="muted">You choose who sees it, and post or send it yourself.</p>
    </div>
  );
}
