/*
  Simulated Google Images and Pinterest results pages (self-contained, no
  network). Only what those pages really show: a search box and a grid of
  images with their source. Everything else belongs to Ace: the "Select"
  chips on each image, the numbers on her selection and the status pill are
  Ace's overlay on the page, owned by Ask Ace, not controls of the site.
*/
import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AceMark } from '../ui/primitives';
import { useSession } from '../state/session';
import { useAce } from '../flow/ace';
import { MADE_PHOTOS, PLATFORM_NAME, refById, type Ref } from '../data/inspiration';
import './inspo.css';

/** A reference image. "Made" ones are drawn here, around a CC0 photo. */
export function RefArt({ r }: { r: Ref }) {
  if (r.kind === 'found') return <img className="ref-img" src={r.img} alt={r.title} loading="lazy" draggable={false} />;
  return (
    <div className={`ref-made ref-${r.made}`} role="img" aria-label={r.title}>
      {r.made === 'ribbon' && (
        <>
          <div className="rm-window"><img src={r.img} alt="" /></div>
          <svg className="rm-bow" viewBox="0 0 120 70" aria-hidden="true">
            <path d="M60 34 C40 6 10 8 12 28 C14 44 40 42 60 34Z" fill="#b3262d" opacity=".92" />
            <path d="M60 34 C80 6 110 8 108 28 C106 44 80 42 60 34Z" fill="#a51f27" opacity=".92" />
            <path d="M58 36 L40 68 L50 66 L60 40Z M62 36 L80 68 L70 66 L60 40Z" fill="#9b1c24" />
            <ellipse cx="60" cy="35" rx="7" ry="6" fill="#c2323a" />
          </svg>
          <svg className="rm-sprig rm-l" viewBox="0 0 60 40" aria-hidden="true"><path d="M2 38 C20 30 34 18 58 4" stroke="#3d5a40" strokeWidth="2" fill="none" /><g fill="#5d7f5a">{[8, 18, 28, 38, 48].map((x, i) => <ellipse key={x} cx={x} cy={34 - i * 7} rx="6" ry="2.4" transform={`rotate(-35 ${x} ${34 - i * 7})`} />)}</g><circle cx="20" cy="36" r="2.6" fill="#b3262d" /><circle cx="25" cy="38" r="2.2" fill="#b3262d" /></svg>
          <svg className="rm-sprig rm-r" viewBox="0 0 60 40" aria-hidden="true"><path d="M2 38 C20 30 34 18 58 4" stroke="#3d5a40" strokeWidth="2" fill="none" /><g fill="#5d7f5a">{[8, 18, 28, 38, 48].map((x, i) => <ellipse key={x} cx={x} cy={34 - i * 7} rx="6" ry="2.4" transform={`rotate(-35 ${x} ${34 - i * 7})`} />)}</g></svg>
          <p className="rm-words">Joy &amp; Peace</p>
        </>
      )}
      {r.made === 'editorial' && (
        <>
          <img className="re-photo" src={r.img} alt="" />
          <p className="re-kicker">From our home to yours · 2026</p>
          <p className="re-words">Season’s<br />Greetings</p>
        </>
      )}
      {r.made === 'yir' && (
        <div className="ry-grid">
          {MADE_PHOTOS.yir.slice(0, 2).map((p) => <img key={p} src={p} alt="" />)}
          <p className="ry-title"><small>A look back at</small>Our Year</p>
          {MADE_PHOTOS.yir.slice(2, 6).map((p) => <img key={p} src={p} alt="" />)}
        </div>
      )}
      {r.made === 'playful' && (
        <>
          <span className="rp-dots" aria-hidden="true" />
          <div className="rp-circle"><img src={r.img} alt="" /></div>
          <p className="rp-words">Merry<br />&amp; Bright</p>
        </>
      )}
    </div>
  );
}

export function Inspo() {
  const [s] = useSession();
  const ace = useAce();
  const q = s.inspo;
  const [text, setText] = useState(q?.query ?? '');
  const typing = !!q && q.stage === 'typing';
  useEffect(() => { if (q && !typing) setText(q.query); }, [q?.query, typing]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null;
  const shown = typing ? q.query.slice(0, q.typed) : text;
  const results = q.stage === 'typing' ? [] : q.order.map(refById);
  const owned = s.askAce === 'inspo';
  const g = q.platform === 'google';

  const tile = (r: Ref) => {
    const n = q.selected.indexOf(r.id);
    return (
      <figure key={r.id} className={`ins-tile${n >= 0 ? ' is-selected' : ''}`} data-ref={r.id} style={g ? { flexGrow: r.w / r.h, flexBasis: `${(r.w / r.h) * 190}px` } : undefined}>
        <div className="ins-img" style={{ aspectRatio: `${r.w} / ${r.h}` }}>
          <RefArt r={r} />
          {owned && (
            <button type="button" className="ins-ace" aria-pressed={n >= 0} aria-label={n >= 0 ? `Selected for Ace as ${n + 1}: ${r.title}. Remove` : `Select for Ace: ${r.title}`} onClick={() => ace.toggleRef(r.id)}>
              {n >= 0 ? <b>{n + 1}</b> : <><AceMark size={12} /> Select</>}
            </button>
          )}
          {owned && n < 0 && q.picks.includes(r.id) && <span className="ins-pick">Suits your photos</span>}
        </div>
        <figcaption>
          {g ? <><span className="ins-site"><i aria-hidden="true">{r.site[0].toUpperCase()}</i>{r.site}</span><span className="ins-title">{r.title}</span></>
            : <><span className="ins-title">{r.title}</span><span className="ins-site">{r.kind === 'found' ? 'Wikimedia Commons' : 'Pine & Paper'}</span></>}
        </figcaption>
      </figure>
    );
  };

  return (
    <div className={`inspo ${g ? 'is-google' : 'is-pinterest'}`}>
      <header className="ins-top">
        {g ? <b className="g-logo" aria-label="Google"><i>G</i><i>o</i><i>o</i><i>g</i><i>l</i><i>e</i></b> : <b className="p-logo" aria-label="Pinterest">P</b>}
        <form className="ins-search" role="search" onSubmit={(e) => { e.preventDefault(); if (text.trim()) ace.inspoSearch(text.trim()); }}>
          {!g && <Search aria-hidden="true" />}
          <input value={shown} readOnly={typing} onChange={(e) => setText(e.target.value)} aria-label={`Search ${PLATFORM_NAME[q.platform]}`} />
          {typing ? <span className="ins-caret" aria-hidden="true" /> : g && <><X aria-hidden="true" className="ins-x" /><Search aria-hidden="true" /></>}
        </form>
      </header>
      {results.length > 0 && (
        <main className={g ? 'ins-rows' : 'ins-masonry'} aria-label="Results">
          {results.map(tile)}
          {g && <span className="ins-fill" aria-hidden="true" />}
        </main>
      )}
      {(typing || q.busy) && <div className="shop-ace ins-status" role="status"><span className="shop-ace-dot" aria-hidden="true" /> {typing ? `Ace is searching ${PLATFORM_NAME[q.platform]}` : q.busy}</div>}
    </div>
  );
}
