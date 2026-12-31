/*
  Guided creation, shared by both entry paths.
  - Reuse: what Ace found in the Canva tab. She confirms what to reuse.
    Her photo and words are creative inputs. The old layout isn't carried
    over: Ace offers fresh directions instead.
  - Picks: three creative directions recommended from the photos she shared,
    each with a true reason. "See all directions" opens the gallery (photo and
    direction, nothing preselected). "Let Ace choose" skips the choice.
  - Directions: other directions for the current card, photo and words kept.
*/
import { Recap } from './blocks';
import { useState } from 'react';
import { Check, FileText, FolderOpen, Image as ImageIcon, LayoutGrid, Search, Sparkles, Upload, X } from 'lucide-react';
import { Button } from '../ui/primitives';
import { CardView } from '../card/CardView';
import { LOOKS } from '../data/looks';
import { ALL_DIRECTIONS, DIRECTIONS, LEAD_PHOTOS, collagePhotos, directionById, effectsOf, photoFor, recommend, recommendFor, usable, type Direction, type Rec, FAMILY_NAME, directionOfCard } from '../data/directions';
import { LEVEL_NAME } from '../data/effects';
import { photoById } from '../data/photos';
import { DRAFT_CARD } from '../data/draft';
import { DEFAULT_ADJUST, useSession, type Card, type Session } from '../state/session';
import { useAce } from '../flow/ace';

export const DRAFT_PHOTO = DRAFT_CARD.photos[0]!;

/** The words the new card starts with, depending on what she chose to reuse. */
export function startingWords(s: Session) {
  const k = s.source === 'draft' ? s.draftKeep : null;
  return { greeting: k?.greeting ? DRAFT_CARD.greeting : 'Happy Holidays', signature: k?.signature ? DRAFT_CARD.signature : '' };
}

/** Every photo she has made available: the Canva photo (if she chose to reuse it) and her imports. */
/** Every photo she has shared, whatever she chose for the card: follow-ups (photo book, video) use these. */
export function allPhotos(s: Session) {
  const draft = s.source === 'draft' && s.draftKeep?.photo ? [DRAFT_PHOTO] : [];
  return [...draft, ...s.photos.filter((p) => !draft.includes(p))];
}

export function availablePhotos(s: Session) {
  const draft = s.source === 'draft' && s.draftKeep?.photo ? [DRAFT_PHOTO] : [];
  // After a folder she chooses which photos to use; Ace then works only with those.
  const own = s.pick.use?.photos.length ? s.photos.filter((p) => s.pick.use!.photos.includes(p)) : s.photos;
  return [...draft, ...own.filter((p) => !draft.includes(p))];
}

/** A card in a direction. Collages fill six tiles from her photos. */
export function cardFor(s: Session, photo: number, d: Direction, photos?: number[]): Card {
  const w = startingWords(s);
  const list = photos ?? (d.layout === 'collage' ? collagePhotos(availablePhotos(s), photo) : [photo]);
  return { photos: list, effects: effectsOf(d, list[0]), adjust: { ...DEFAULT_ADJUST, mood: d.mood ?? null }, look: d.look, layout: d.layout, frame: null, greeting: w.greeting, font: d.look === 'foldline' ? 'sans' : LOOKS[d.look].font, size: 'M', ink: null, place: d.place, signature: w.signature };
}

export const recsFor = (s: Session): Rec[] => { const av = availablePhotos(s); return av.length === 1 ? recommendFor(av[0], av) : recommend(av); };

/** The gallery: a collage needs at least six photos. */
export function directionsFor(s: Session) {
  const av = availablePhotos(s);
  return DIRECTIONS.filter((d) => usable(d, av));
}
void ALL_DIRECTIONS;

/* ---------- Reuse from the Canva tab ---------- */
export function Reuse() {
  const [s] = useSession();
  const ace = useAce();
  // She already chose a photo here: Ace offers her words only, and keeps the new photo (Sherry, Dec 31).
  const hasPhotos = s.photos.length > 0;
  const [keep, setKeep] = useState({ photo: !hasPhotos, greeting: true, signature: !hasPhotos, design: false });
  const done = s.draftKeep;
  const items: { key: keyof typeof keep; label: string; detail: string; thumb?: boolean }[] = [
    { key: 'photo', label: 'Your photo', detail: 'The photo you uploaded to Canva', thumb: true },
    { key: 'greeting', label: `“${DRAFT_CARD.greeting}”`, detail: 'The message you wrote' },
    { key: 'signature', label: `“${DRAFT_CARD.signature}”`, detail: 'Your signature' },
  ];

  if (done) {
    const used = items.filter((i) => done[i.key]).map((i) => i.key === 'design' ? 'its design as an option' : i.detail.replace('Your ', 'your ').replace('The message you wrote', 'your message').replace('The photo you uploaded to Canva', 'your photo'));
    return (
      <Recap rows={[['What should I keep from your Canva card?', used.length ? used.join(', ') : 'Nothing, start fresh']]} />
    );
  }
  return (
    <div className="msg-ace">
      <p>{hasPhotos ? 'I read the card in your Canva tab. I’ll keep the photo you just chose and can bring over the message you wrote. Your Canva card stays exactly as it is.' : 'I read the card in your Canva tab. Here’s what I can reuse. Your Canva card stays exactly as it is.'}</p>
      <div className="reuse">
        <div className="reuse-src">
          <CardView card={DRAFT_CARD} width={150} label="Your unfinished card in Canva" />
          <span>From your Canva tab</span>
        </div>
        <ul className="reuse-list" aria-label="What to reuse">
          {items.map((i) => (
            <li key={i.key}>
              <label className={keep[i.key] ? 'is-on' : ''}>
                <input type="checkbox" checked={keep[i.key]} onChange={() => setKeep((k) => ({ ...k, [i.key]: !k[i.key] }))} />
                {i.thumb && <img src={photoById(DRAFT_PHOTO).src} alt="" />}
                <span><b>{i.label}</b><small>{i.detail}</small></span>
              </label>
            </li>
          ))}
          <li className="is-na"><X aria-hidden="true" /><span><b>Its layout</b><small>Not carried over. I’ll suggest fresh directions for your photo and words.</small></span></li>
          <li className="is-na"><X aria-hidden="true" /><span><b>Two snowflake stickers</b><small>Canva’s own artwork, so they stay there</small></span></li>
        </ul>
      </div>
      <div className="row-actions">
        <Button variant="primary" onClick={() => ace.useDraft(keep)}>Use these</Button>
        <Button variant="ghost" onClick={() => ace.useDraft({ photo: false, greeting: false, signature: false, design: false })}>Start fresh with my photos</Button>
      </div>
    </div>
  );
}

/* ---------- Photos and creative directions ---------- */
const levelOf = (d: Direction) => LEVEL_NAME[d.level ?? 'keep'];

/** One visual option: Ace's answer-row fill, border and selected state, as a tile with a large preview. */
export function VisualOption({ card, title, meta, why, on, onClick, label }: { card: Card; title: string; meta?: string; why?: string; on?: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className={`vopt${on ? ' is-on' : ''}`} aria-pressed={on} onClick={onClick}>
      <span className="vopt-card"><CardView card={card} width="100cqw" label={label} /></span>
      <b>{title}</b>
      {meta && <small className="vopt-meta">{meta}</small>}
      {why && <span className="vopt-why">{why}</span>}
    </button>
  );
}

/** After a folder: she chooses the photos first. Nothing is preselected; the best ones carry a badge. */
export function PhotoChoice({ latest }: { latest: boolean }) {
  const [s] = useSession();
  const ace = useAce();
  const [sel, setSel] = useState<number[]>([]);
  const pool = s.photos;
  const use = s.pick.use;
  const idea = s.pick.idea?.length ? directionById(s.pick.idea[0]) : null;
  // With a style in mind, recommend the photos that style can use; otherwise the strongest card photos.
  const fits = idea ? pool.filter((id) => usable(idea, [id])) : [];
  const rec = (fits.length ? [...fits, ...LEAD_PHOTOS.map(([id]) => id).filter((id) => !fits.includes(id))] : LEAD_PHOTOS.map(([id]) => id)).filter((id) => pool.includes(id)).slice(0, idea ? Math.max(1, Math.min(4, fits.length)) : 4);
  if (use) {
    const names = use.photos.map((id) => photoById(id).alt);
    const v = names.length <= 2 ? names.join(' and ') : `${names.length} photos`;
    return <Recap rows={[['Which photos should I use?', `${v}${use.by === 'ace' ? ' (Ace’s recommendation)' : ''}`]]} />;
  }
  if (!latest) return null;
  const toggle = (id: number) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const n = sel.length;
  return (
    <div className="msg-ace lead-msg">
      <p>I found {pool.length} photos. Which ones should I use{idea ? ` for your ${idea.name.toLowerCase()} card` : ''}? I marked the ones that would work best{idea ? ' for it' : ' for a card'}.</p>
      <div className="lead-grid" role="group" aria-label="Your photos">
        {pool.map((id) => {
          const p = photoById(id); const on = sel.includes(id); const r = rec.includes(id);
          return (
            <button key={id} type="button" role="checkbox" aria-checked={on} aria-label={`${p.alt}${r ? ', recommended' : ''}`} title={p.note} className={`lead-tile${on ? ' is-on' : ''}`} onClick={() => toggle(id)}>
              <img src={p.src} alt="" />
              {r && <span className="lead-badge">Recommended</span>}
              <span className="lead-check" aria-hidden="true">{on && <Check />}</span>
            </button>
          );
        })}
      </div>
      <details className="lead-why-list">
        <summary>Why these?</summary>
        <ul>{rec.map((id) => <li key={id}><b>{photoById(id).alt}:</b> {fits.includes(id) && idea ? `I can make a ${idea.name.toLowerCase()} card from it.` : (LEAD_PHOTOS.find(([x]) => x === id)?.[1] ?? '')}</li>)}</ul>
      </details>
      <div className="lead-actions">
        <Button variant="primary" disabled={!n} onClick={() => ace.choosePhotos(sel)}>{n ? `Use ${n} photo${n === 1 ? '' : 's'}` : 'Select photos'}</Button>
        <button type="button" className="chip-btn" onClick={() => ace.choosePhotos('recommended')}><Sparkles aria-hidden="true" />Use recommended photos</button>
        <button type="button" className="chip-btn" onClick={() => setSel(n === pool.length ? [] : [...pool])}>{n === pool.length ? 'Clear' : 'Select all'}</button>
      </div>
    </div>
  );
}

export function Picks({ latest }: { latest: boolean }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const { photo, dir, all, done, via } = s.pick;
  const [inspo, setInspo] = useState(false);
  const [fam, setFam] = useState<string>('all');
  const pool = availablePhotos(s);
  const recs = recsFor(s);
  const draft = s.source === 'draft';
  const shown = photo ?? recs[0]?.photos[0] ?? pool[0];

  if (done) {
    const d = dir ? directionById(dir) : null;
    const how = via === 'ace' ? ' (Ace chose)' : '';
    // Her answer only. The photos are already recapped when she chose them, so they aren't repeated.
    const photosAsked = s.messages.some((m) => m.kind === 'photoChoice');
    return <Recap rows={[['Which direction would you like?', `${d?.name ?? ''}${how}`], ...(photosAsked ? [] : [['Which photos?', d?.layout === 'collage' ? 'Six of your photos' : photo != null ? photoById(photo).alt : ''] as [string, string]])]} />;
  }
  if (!latest || shown == null) return null;
  // Progressive disclosure (Sherry, Dec 30): three recommendations up front; every other style,
  // inspiration and "Choose for me" sit in one quiet row. Her own idea goes in the chat composer.
  const families = (['stationery', 'art', 'scenes', 'story'] as const).map((f) => ({ f, list: directionsFor(s).filter((d) => d.family === f) })).filter((x) => x.list.length);
  return (
    <div className="msg-ace picks-msg">
      <p>{s.pick.use ? (s.pick.use.photos.length === 1 ? 'Three directions for your photo:' : `Three directions for the ${s.pick.use.photos.length} photos you chose:`) : draft ? 'Here are three fresh directions for your photo and words.' : `I looked through your ${s.photos.length} photos. Three directions that suit them:`}</p>
      <div className="vopts" role="list" aria-label="Recommended directions">
        {recs.slice(0, 3).map((r, i) => {
          const d = directionById(r.dir);
          return <div role="listitem" key={r.dir}><VisualOption card={cardFor(s, r.photos[0], d, r.photos)} title={d.name} why={r.why} label={`${d.name}, recommended`} onClick={() => ace.createFrom(i)} /></div>;
        })}
      </div>
      <div className="picks-more" role="group" aria-label="More ways to start">
        <button type="button" className="chip-btn" aria-expanded={all} onClick={() => dispatch({ type: 'setPick', pick: { all: !all } })}><LayoutGrid aria-hidden="true" />{all ? 'Fewer styles' : 'Explore more styles'}</button>
        <button type="button" className="chip-btn" aria-expanded={inspo} onClick={() => setInspo(!inspo)}><ImageIcon aria-hidden="true" />Use inspiration</button>
        <button type="button" className="chip-btn" onClick={() => ace.createCard('rec')}><Sparkles aria-hidden="true" />Choose for me</button>
        {s.source !== 'draft' && <button type="button" className="chip-btn" onClick={() => { dispatch({ type: 'draft', text: 'I already started a card in Canva' }); dispatch({ type: 'send' }); }}><FileText aria-hidden="true" />I started one in Canva</button>}
      </div>
      {inspo && (
        <div className="picks-sub" role="group" aria-label="Use inspiration">
          <button type="button" className="chip-btn" onClick={() => dispatch({ type: 'openPicker', mode: 'files', for: 'composer' })}><Upload aria-hidden="true" />Upload an image</button>
          <button type="button" className="chip-btn" onClick={() => { dispatch({ type: 'draft', text: 'Find inspiration online' }); dispatch({ type: 'send' }); }}><Search aria-hidden="true" />Find inspiration online</button>
        </div>
      )}
      {all && (
        <div className="library" role="group" aria-label="More styles">
          <div className="lib-photos">
            <span className="lib-label" id="q-photo">Shown on</span>
            <div className="lib-strip" role="radiogroup" aria-labelledby="q-photo">
              {pool.map((id) => {
                const p = photoById(id);
                return (
                  <button key={id} type="button" role="radio" aria-checked={shown === id} aria-label={p.alt} title={p.alt} className={`lib-thumb${shown === id ? ' is-on' : ''}`} onClick={() => dispatch({ type: 'setPick', pick: { photo: id } })}>
                    <img src={p.src} alt="" />
                    {id === DRAFT_PHOTO && draft && <span className="pick-badge">Canva</span>}
                  </button>
                );
              })}
              {draft && !s.photos.length && <button type="button" className="lib-thumb is-add" aria-label="Add more of your photos" onClick={() => dispatch({ type: 'openPicker', mode: 'folder', for: 'slot' })}><FolderOpen aria-hidden="true" /></button>}
            </div>
          </div>
          <div className="lib-filter" role="radiogroup" aria-label="Kind of style">
            {[['all', 'All styles'] as const, ...families.map(({ f }) => [f, FAMILY_NAME[f]] as const)].map(([k, label]) => (
              <button key={k} type="button" role="radio" aria-checked={fam === k} className={`chip-btn${fam === k ? ' is-on' : ''}`} onClick={() => setFam(k)}>{label}</button>
            ))}
          </div>
          <div className="style-grid">
            {families.filter(({ f }) => fam === 'all' || fam === f).flatMap(({ list }) => list).map((d) => {
              const p = photoFor(d, pool, shown) ?? shown;
              return <VisualOption key={d.id} card={cardFor(s, p, d)} meta={levelOf(d)} title={d.name} label={`${d.name} direction`} on={dir === d.id} onClick={() => ace.createWith(d.id, p)} />;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** The edit that moves the current card to a direction, keeping her words. */
export function directionChange(s: Session, card: Card, d: Direction) {
  const first0 = card.photos.find((p) => p != null) ?? availablePhotos(s)[0];
  const first = d.effect ? photoFor(d, availablePhotos(s), first0) ?? first0 : first0;
  const photos = d.layout === 'collage' ? collagePhotos(availablePhotos(s), first ?? undefined) : [first];
  return {
    change: { look: d.look, layout: d.layout, place: d.place, frame: null, ink: null, photos, effects: d.effect ? { ...card.effects, ...effectsOf(d, photos[0]) } : {}, adjust: { ...card.adjust, mood: d.mood ?? null }, font: d.look === 'foldline' ? 'sans' as const : LOOKS[d.look].font },
    note: d.layout === 'collage' ? `Changed to the ${d.name.toLowerCase()} direction, with six of your photos. Words kept.` : `Changed to the ${d.name.toLowerCase()} direction. Photo and words kept.`,
  };
}

/** One frame direction with another direction's photo treatment, e.g. the ribbon frame around the watercolor portrait. */
export function combineChange(s: Session, card: Card, frame: Direction, fx: Direction) {
  const av = availablePhotos(s);
  const p = photoFor(fx, av, card.photos.find((x) => x != null) ?? null) ?? av[0];
  const base = directionChange(s, card, frame).change;
  return {
    change: { ...base, photos: [p], effects: effectsOf(fx, p), adjust: { ...base.adjust, mood: null } },
    note: `Combined the ${frame.name.toLowerCase()} with the ${fx.name.toLowerCase()}. Your original photo is kept.`,
  };
}

/* ---------- Other directions for the current card ---------- */
export function Directions({ mid, stale }: { mid: string; stale: boolean }) {
  const [s, dispatch] = useSession();
  if (!s.card) return null;
  const card = s.card;
  const chosen = s.built[mid];
  if (chosen) return <Recap rows={[['Which direction would you like?', chosen]]} />;
  if (stale) return <div className="msg-ace"><p className="fine">A few other directions were shown here.</p></div>;
  return (
    <div className="msg-ace">
      <p>Your card in other directions, with your words kept.</p>
      <div className="question" role="group" aria-label="Directions">
        <div className="vopts is-small" role="list" aria-label="Directions">
          {directionsFor(s).filter((d) => d.id !== directionOfCard(card)?.id).map((d) => {
            const { change: next, note } = directionChange(s, card, d);
            return <div role="listitem" key={d.id}><VisualOption card={{ ...card, ...next }} meta={levelOf(d)} title={d.name} label={`${d.name} direction`} onClick={() => { dispatch({ type: 'patch', patch: { built: { ...s.built, [mid]: d.name } } }); dispatch({ type: 'edit', change: next, note, result: d.story ?? d.name }); }} /></div>;
          })}
        </div>
      </div>
    </div>
  );
}
