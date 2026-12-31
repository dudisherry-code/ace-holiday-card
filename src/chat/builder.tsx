/*
  Optional creative exploration (proposed; generation is SIMULATED).
  - Builder: a guided prompt in Ace's question pattern. Four optional picks
    (approach, atmosphere, details, inspiration), plus her own words. Ace
    writes the prompt in plain language before it creates anything.
  - Inspiration: an uploaded image (its colors are really read in the
    browser), a link, an open tab, or a web search (simulated: the results
    are Ace's own directions shown with her photos, not third-party images).
  - Variations: three takes on the current card's direction.
  Nothing here is required. The three recommendations stay the main path.
*/
import { Recap } from './blocks';
import { useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Globe, Image as ImageIcon, Link2, PanelTop } from 'lucide-react';
import { Button } from '../ui/primitives';
import { CardView } from '../card/CardView';
import { DIRECTIONS, directionById, directionOfCard, fontsFor, photoFor, usable, type Direction } from '../data/directions';
import { LEVEL_NAME } from '../data/effects';
import { LOOKS } from '../data/looks';
import { useSession, type Card } from '../state/session';
import { useAce } from '../flow/ace';
import { availablePhotos, cardFor, directionChange, VisualOption } from './create';

type Approach = 'keep' | 'reimagine' | 'art' | 'story';
type Mood = 'cozy' | 'snowy' | 'elegant' | 'playful';
type Detail = 'ribbons' | 'sprigs' | 'gold' | 'snow' | 'lights';
type Ref = { kind: 'image'; name: string; src: string; colors: string[] } | { kind: 'link'; url: string } | { kind: 'tab'; title: string } | { kind: 'web'; dir: string };

const APPROACH: { id: Approach; dir: string; title: string; detail: string }[] = [
  { id: 'keep', dir: 'ribbon', title: LEVEL_NAME.keep, detail: 'Your photo as it is, with a designed frame' },
  { id: 'reimagine', dir: 'winter', title: LEVEL_NAME.reimagine, detail: 'The four of you in a new holiday setting' },
  { id: 'art', dir: 'watercolor', title: LEVEL_NAME.art, detail: 'An artistic, painted take on your photo' },
  { id: 'story', dir: 'collage', title: 'Tell your year', detail: 'Several photos, one story' },
];
const MOODS: { id: Mood; title: string; swatch: string }[] = [
  { id: 'cozy', title: 'Cozy and warm', swatch: 'linear-gradient(135deg, #6e2f1a, #c77a3a 55%, #f2c27b)' },
  { id: 'snowy', title: 'Snowy and magical', swatch: 'linear-gradient(135deg, #14223d, #3c5a8a 55%, #e6eef8)' },
  { id: 'elegant', title: 'Elegant and minimal', swatch: 'linear-gradient(135deg, #f3f0ea, #f3f0ea 55%, #151515 56%)' },
  { id: 'playful', title: 'Bright and playful', swatch: 'linear-gradient(135deg, #e5432f, #ffd23f 60%, #2b3a8c)' },
];
const DETAILS: { id: Detail; title: string }[] = [
  { id: 'ribbons', title: 'Ribbons and bows' }, { id: 'sprigs', title: 'Winter sprigs' }, { id: 'gold', title: 'Gold accents' },
  { id: 'snow', title: 'Falling snow' }, { id: 'lights', title: 'String lights' },
];
/** What each direction makes, in plain words. Used to write the prompt. */
export const PROMPT: Record<string, string> = {
  ribbon: 'your original photo in an arched frame under a hand-painted bow',
  watercolor: 'the four of you painted in soft watercolor on textured paper',
  storybook: 'the four of you as a hand-painted storybook scene',
  winter: 'the four of you walking through a snowy forest in warm light',
  cabin: 'the four of you by the fire in a cozy cabin',
  studio: 'a festive studio portrait of the four of you',
  globe: 'your photo inside a glass snow globe on a wooden base',
  editorial: 'one strong photo in black and white, with big italic type',
  traditional: 'your whole photo in a pine-and-berry wreath with a ribbon banner',
  collage: 'six moments from your year, with a title tile',
  graphic: 'bold color, a round crop and happy type',
  handwritten: 'a snapshot taped to paper, with a handwritten note',
};

/** Her picks and words → one direction. Words win over picks when they name a look. */
function resolve(a: Approach | null, m: Mood | null, d: Detail[], words: string, ref: Ref | null, av: number[]): Direction {
  const ok = (id: string) => usable(directionById(id), av);
  const t = words.toLowerCase();
  const byWords = /snow ?globe/.test(t) ? 'globe' : /watercolou?r|paint/.test(t) ? 'watercolor' : /cabin|fire/.test(t) ? 'cabin' : /forest|wonderland/.test(t) ? 'winter'
    : /ribbon|bow/.test(t) ? 'ribbon' : /editorial|magazine|minimal/.test(t) ? 'editorial' : /collage|year|story/.test(t) ? 'collage' : /retro|playful|bold/.test(t) ? 'graphic' : /pine|wreath|botanical|traditional/.test(t) ? 'traditional' : null;
  const pick = (...ids: string[]) => ids.find(ok) ?? 'ribbon';
  if (byWords && ok(byWords)) return directionById(byWords);
  if (ref?.kind === 'web' && ok(ref.dir)) return directionById(ref.dir);
  if (a === 'reimagine') return directionById(m === 'cozy' ? pick('cabin', 'winter') : pick('winter', 'cabin'));
  if (a === 'art') return directionById(pick('watercolor', 'storybook'));
  if (a === 'story') return directionById(pick('collage', 'handwritten'));
  if (m === 'snowy' || d.includes('snow')) return directionById(pick('globe', 'ribbon'));
  if (m === 'elegant') return directionById(pick('editorial', 'ribbon'));
  if (m === 'playful') return directionById(pick('graphic'));
  if (d.includes('sprigs') && !d.includes('ribbons')) return directionById(pick('traditional', 'ribbon'));
  return directionById(pick('ribbon'));
}

/** A light or dark color from her inspiration image, suited to the direction's paper. */
function frameFrom(colors: string[], d: Direction) {
  if (!colors.length) return null;
  const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
  const dark = lum(LOOKS[d.look].bg) < 0.5;
  const sorted = [...colors].sort((a, b) => lum(a) - lum(b));
  const c = dark ? sorted[0] : sorted[sorted.length - 1];
  if (dark) return c;
  // Light papers: soften the color toward white so the card stays readable.
  const n = parseInt(c.slice(1), 16), mix = (v: number) => Math.round(v + (255 - v) * 0.7);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map(mix).map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Reads the main colors of an image she uploads (really, in the browser). */
function readColors(src: string): Promise<string[]> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 24; c.height = 24;
      const x = c.getContext('2d')!; x.drawImage(img, 0, 0, 24, 24);
      const d = x.getImageData(0, 0, 24, 24).data;
      const bins = new Map<string, number>();
      for (let i = 0; i < d.length; i += 4) {
        const k = [d[i], d[i + 1], d[i + 2]].map((v) => Math.round(v / 51) * 51).map((v) => v.toString(16).padStart(2, '0')).join('');
        bins.set(k, (bins.get(k) ?? 0) + 1);
      }
      res([...bins.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => `#${k}`));
    };
    img.onerror = () => res([]);
    img.src = src;
  });
}

export function Builder({ latest, mid, initial = 0 }: { latest: boolean; mid: string; initial?: number }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const av = availablePhotos(s);
  const [step, setStep] = useState(initial);
  const [a, setA] = useState<Approach | null>(null);
  const [m, setM] = useState<Mood | null>(null);
  const [d, setD] = useState<Detail[]>([]);
  const [ref, setRef] = useState<Ref | null>(null);
  const [words, setWords] = useState('');
  const [link, setLink] = useState('');
  const [web, setWeb] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const approaches = APPROACH.filter((x) => usable(directionById(x.dir), av) || (x.id === 'story' && usable(directionById('handwritten'), av)));
  const dir = useMemo(() => resolve(a, m, d, words, ref, av), [a, m, d, words, ref, av]);
  const photo = photoFor(dir, av, s.pick.photo ?? s.card?.photos.find((p) => p != null) ?? null) ?? av[0];
  const frame = ref?.kind === 'image' ? frameFrom(ref.colors, dir) : null;
  const preview: Card = { ...cardFor(s, photo, dir), ...(frame ? { frame } : {}), ...(s.card ? { greeting: s.card.greeting, signature: s.card.signature } : {}) };
  const prompt = [
    PROMPT[dir.id] ?? dir.name,
    m && MOODS.find((x) => x.id === m)!.title.toLowerCase(),
    d.length && `with ${d.map((x) => DETAILS.find((y) => y.id === x)!.title.toLowerCase()).join(', ')}`,
    ref?.kind === 'image' ? 'in the colors of your image' : ref?.kind === 'link' ? 'inspired by the page you linked' : ref?.kind === 'tab' ? `inspired by your ${ref.title} tab` : null,
    words.trim() && `“${words.trim()}”`,
  ].filter(Boolean).join(', ');
  const tabs = s.openTabs.filter((t): t is 'foldline' | 'mail' | 'wa' => t !== 'ace' && t !== 'shop').map((t) => ({ foldline: 'Canva', mail: 'Gmail', wa: 'WhatsApp' }[t]));

  const used = s.built[mid];
  if (used || !latest) return used ? <Recap rows={[['Describe your style', used]]} /> : null;

  const steps = [
    { h: 'Which approach?', body: (
      <div className="vopts is-small">{approaches.map((x) => { const dd = directionById(usable(directionById(x.dir), av) ? x.dir : 'handwritten'); const p = photoFor(dd, av) ?? av[0]; return <VisualOption key={x.id} card={cardFor(s, p, dd)} title={x.title} why={x.detail} label={x.title} on={a === x.id} onClick={() => { setA(a === x.id ? null : x.id); setStep(1); }} />; })}</div>
    ) },
    { h: 'What atmosphere?', body: (
      <div className="q-opts is-swatches">{MOODS.map((x) => <button key={x.id} type="button" className={`q-opt${m === x.id ? ' is-on' : ''}`} aria-pressed={m === x.id} onClick={() => { setM(m === x.id ? null : x.id); setStep(2); }}><span className="swatch" style={{ background: x.swatch }} />{x.title}</button>)}</div>
    ) },
    { h: 'Any details you love?', body: (
      <div className="pills">{DETAILS.map((x) => { const on = d.includes(x.id); return <button key={x.id} type="button" className={`pill${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => setD(on ? d.filter((y) => y !== x.id) : [...d, x.id])}>{on && <Check aria-hidden="true" />}{x.title}</button>; })}</div>
    ) },
    { h: 'Anything to take inspiration from?', body: (
      <>
        <div className="q-opts">
          <button type="button" className={`q-opt${ref?.kind === 'image' ? ' is-on' : ''}`} onClick={() => file.current?.click()}><ImageIcon aria-hidden="true" /> {ref?.kind === 'image' ? `Using ${ref.name}` : 'Upload an image'}</button>
          <button type="button" className={`q-opt${web || ref?.kind === 'web' ? ' is-on' : ''}`} onClick={() => setWeb(!web)}><Globe aria-hidden="true" /> Find ideas on the web</button>
          {tabs.map((t) => <button key={t} type="button" className={`q-opt${ref?.kind === 'tab' && ref.title === t ? ' is-on' : ''}`} onClick={() => setRef({ kind: 'tab', title: t })}><PanelTop aria-hidden="true" /> Use my {t} tab</button>)}
          <form className="q-opt is-input" onSubmit={(e) => { e.preventDefault(); if (/^https?:\/\/\S+/.test(link.trim())) setRef({ kind: 'link', url: link.trim() }); }}>
            <Link2 aria-hidden="true" /><input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste a link" aria-label="Paste a link for inspiration" />
          </form>
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => {
          const f = e.target.files?.[0]; if (!f) return;
          const r = new FileReader(); r.onload = async () => { const src = String(r.result); setRef({ kind: 'image', name: f.name, src, colors: await readColors(src) }); }; r.readAsDataURL(f);
        }} />
        {ref?.kind === 'image' && <p className="insp-colors"><img src={ref.src} alt="" /> Colors from your image: {ref.colors.map((c) => <span key={c} className="dot" style={{ background: c }} />)}</p>}
        {web && <WebIdeas onPick={(id) => { setRef({ kind: 'web', dir: id }); setWeb(false); }} picked={ref?.kind === 'web' ? ref.dir : null} />}
      </>
    ) },
  ];

  return (
    <div className="msg-ace">
      <p>A few optional picks to describe your style. Skip any for my best guess.</p>
      <div className="question" role="group" aria-labelledby="bq-h">
        <div className="question-head">
          <h2 id="bq-h">{steps[step].h}</h2>
          <span className="pager">
            <button type="button" aria-label="Previous question" disabled={step === 0} onClick={() => setStep(step - 1)}><ChevronLeft /></button>
            {step + 1} of {steps.length}
            <button type="button" aria-label="Next question" disabled={step === steps.length - 1} onClick={() => setStep(step + 1)}><ChevronRight /></button>
          </span>
        </div>
        {steps[step].body}
        <div className="question-foot">
          {step < steps.length - 1 && <button type="button" className="link q-skip" onClick={() => setStep(step + 1)}>Skip</button>}
        </div>
      </div>
      <label className="builder-words"><span>Or describe it in your own words</span>
        <input value={words} onChange={(e) => setWords(e.target.value)} placeholder="For example: a snow globe with gold details" />
      </label>
      <div className="builder-result">
        <span className="vopt-card builder-card"><CardView card={preview} width="100cqw" label="Preview of your style" /></span>
        <div>
          <small className="vopt-meta">{LEVEL_NAME[dir.level ?? 'keep']}</small>
          <p className="builder-prompt">{prompt.replace(/^./, (c) => c.toUpperCase())}.</p>
          <div className="row-actions">
            <Button variant="primary" onClick={() => { dispatch({ type: 'patch', patch: { built: { ...s.built, [mid]: prompt.replace(/^./, (c) => c.toUpperCase()) } } }); ace.createWith(dir.id, photo, frame ? { frame } : undefined); }}>{s.card ? 'Use this style' : 'Create my card'}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** "Find ideas on the web" (simulated): styles Ace found, each shown with her photos. */
function WebIdeas({ onPick, picked }: { onPick: (id: string) => void; picked: string | null }) {
  const [s] = useSession();
  const av = availablePhotos(s);
  const ids = ['ribbon', 'watercolor', 'globe', 'winter', 'collage', 'editorial'].filter((id) => usable(directionById(id), av)).slice(0, 4);
  return (
    <div className="web-ideas">
      <p className="muted">Ideas from around the web for “holiday card ideas”, shown with your photos:</p>
      <div className="vopts is-small">{ids.map((id) => { const d = directionById(id); const p = photoFor(d, av) ?? av[0]; return <VisualOption key={id} card={cardFor(s, p, d)} title={d.name} label={d.name} on={picked === id} onClick={() => onPick(id)} />; })}</div>
    </div>
  );
}

/** In the chat: "find inspiration" without the builder. */
export function Inspiration({ query, mid, stale }: { query: string; mid: string; stale: boolean }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  if (s.built[mid]) return <Recap rows={[['Which idea would you like?', s.built[mid]]]} />;
  if (stale) return <div className="msg-ace"><p className="fine">A few ideas from the web were shown here.</p></div>;
  const av = availablePhotos(s);
  const ids = ['ribbon', 'watercolor', 'globe', 'winter', 'cabin', 'collage', 'editorial', 'traditional'].filter((id) => usable(directionById(id), av)).slice(0, 4);
  return (
    <div className="msg-ace">
      <p>I looked for {query ? (/^https?:/.test(query) ? 'styles like the page you linked' : `${query} holiday card ideas`) : 'holiday card ideas'} across the web. Four styles that suit your photos:</p>
      <div className="vopts is-small">{ids.map((id) => {
        const d = directionById(id);
        if (s.card) { const { change, note } = directionChange(s, s.card, d); return <VisualOption key={id} card={{ ...s.card, ...change }} meta={LEVEL_NAME[d.level ?? 'keep']} title={d.name} label={d.name} onClick={() => { dispatch({ type: 'patch', patch: { built: { ...s.built, [mid]: d.name } } }); dispatch({ type: 'edit', change, note, result: d.story ?? d.name }); }} />; }
        const p = photoFor(d, av) ?? av[0];
        return <VisualOption key={id} card={cardFor(s, p, d)} meta={LEVEL_NAME[d.level ?? 'keep']} title={d.name} label={d.name} onClick={() => ace.createWith(id, p)} />;
      })}</div>
    </div>
  );
}

/** Three takes on the current direction: color, type and photo. */
export function Variations({ mid, stale }: { mid: string; stale: boolean }) {
  const [s, dispatch] = useSession();
  if (!s.card) return null;
  if (s.built[mid]) return <Recap rows={[['Which take would you like?', s.built[mid]]]} />;
  if (stale) return <div className="msg-ace"><p className="fine">A few variations were shown here.</p></div>;
  const card = s.card;
  const d = directionOfCard(card);
  const look = LOOKS[card.look];
  const fonts = fontsFor(card);
  const av = availablePhotos(s);
  const first = card.photos.find((p) => p != null);
  const other = d && !d.effect && card.layout !== 'collage' ? av.find((p) => p !== first && (d.id !== 'ribbon' || [35, 38, 39, 46].includes(p))) : undefined;
  const inked = ['painted', 'cinema', 'globe'].includes(card.layout ?? '');
  const inks = ['#b3262d', '#21412f', '#c8a85b', '#1f2f4f', '#ffffff'].filter((c) => c !== (card.ink ?? look.ink));
  const opts: { label: string; change: Partial<Card> }[] = [
    inked ? { label: 'Another greeting color', change: { ink: inks[card.layout === 'painted' ? 1 : 2] } } : { label: 'Another color', change: { frame: look.accents.find((c) => c !== (card.frame ?? look.bg)) ?? look.accents[1] } },
    { label: 'Another typeface', change: { font: fonts.find((f) => f !== card.font) ?? fonts[0] } },
    other != null ? { label: 'Another photo', change: { photos: [other, ...card.photos.slice(1)] } } : { label: 'Bolder greeting', change: { size: card.size === 'L' ? 'M' : 'L', frame: look.accents[2] ?? null } },
  ];
  return (
    <div className="msg-ace">
      <p>Three takes on {d?.name.toLowerCase() ?? 'this design'}:</p>
      <div className="vopts">{opts.map((o) => <VisualOption key={o.label} card={{ ...card, ...o.change }} title={o.label} label={o.label} onClick={() => { dispatch({ type: 'patch', patch: { built: { ...s.built, [mid]: o.label } } }); dispatch({ type: 'edit', change: o.change, note: `${o.label}, same direction.`, result: `${o.label}, same direction.` }); }} />)}</div>
    </div>
  );
}

void DIRECTIONS;
