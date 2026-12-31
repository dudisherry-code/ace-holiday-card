/*
  Ace's simulated side of the conversation. Responses are prepared, delays are
  believable, and every action that matters waits for Rachel.
*/
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { ms } from '../demo/pace';
import { LOOKS } from '../data/looks';
import { DIRECTIONS, LEAD_PHOTOS, directionById, directionOfCard, frameOk, keepEveryone, photoFor, usable, type Direction } from '../data/directions';
import { availablePhotos, cardFor, combineChange, directionChange, recsFor } from '../chat/create';
import { DEFAULT_ADJUST, useSession, type Block, type Card, type Reach, type Session, type ShareIntent, type Touch } from '../state/session';
import { CHANNEL_NAME, CONTACTS, contactById, type Channel } from '../data/contacts';
import { photoById } from '../data/photos';
import { editableIds, firstOf, parseRewrite, rewrite } from './rewrite';
import { STORES } from '../data/gifts';
import { PLATFORM_NAME, platformIn, queryFor, refById, search, type Platform } from '../data/inspiration';
import { interpretIdea, parseCreative, type BonusId, type Command } from './commands';
import { intentFor } from '../composer/guidance';
import { parse } from './commands';
import { DRAFT_CARD } from '../data/draft';
import { personalMessage, channelState, coverage, messageFor, withFallback } from './messages';

export { DRAFT_CARD };

type Ace = {
  createCard: (mode: 'chosen' | 'rec') => void;
  createFrom: (index: number) => void;
  choosePhotos: (ids: number[] | 'recommended') => void;
  createWith: (dir: string, photo: number, patch?: Partial<Card>, line?: string) => void;
  compareShops: (product: string) => void;
  findInspiration: (text: string, platform?: Platform, query?: string) => void;
  inspoSearch: (query: string, like?: string[]) => void;
  toggleRef: (id: string) => void;
  askInspo: (text: string) => void;
  inspoCreate: (text: string, inChat?: boolean) => void;
  surprise: () => void;
  openBuilder: () => void;
  bonus: (id: BonusId) => void;
  useDraft: (keep: NonNullable<Session['draftKeep']>) => void;
  stop: () => void;
  approve: () => void;
  share: (intent?: ShareIntent) => void;
  chooseReach: (reach: Reach) => void;
  setTouch: (t: Touch) => void;
  allowContacts: () => void;
  chooseChannels: (order: Channel[]) => void;
  pickApp: (ch: Channel) => void;
  /** Hand her message (and the card, or the video) to an app. She picks who gets it there. */
  openIn: (ch: Channel, d: { message: string; subject?: string; note?: string; attach?: 'card' | 'video' | 'animated'; personal?: boolean; names?: boolean }) => void;
  /** She sent it in the app: WhatsApp and Gmail are tabs in Ace, so Ace sees what went out. Messages is the Mac app: Ace only knows it opened. */
  sentIn: (ch: Channel, ids: string[]) => void;
  cancelCompose: () => void;
  sendTo: (ch: Channel, ids: string[], message: string, opts?: { personal?: boolean; names?: boolean }) => void;
  prepareAll: () => void;
  sendChannel: (ch: 'email' | 'whatsapp') => void;
  askOnPage: (text: string) => void;
  undoRewrite: () => void;
  handoff: () => void;
  stopWhatsApp: () => void;
  backToChat: () => void;
  openInMessages: (id: string) => void;
  confirmOpenMessages: () => void;
  finish: () => void;
  animate: () => void;
};

const APPS_ALL = ['whatsapp', 'imessage', 'email'] as const;
const Ctx = createContext<Ace | null>(null);
const wait = (n: number) => new Promise((r) => setTimeout(r, ms(n)));
const short = (t: string) => t.replace(/[“”"]/g, '').split(/,| · /)[0].trim();

const cur0Photo = (st: Session) => st.card?.photos.find((p) => p != null) ?? st.pick.photo;
export function AceProvider({ children }: { children: ReactNode }) {
  const [s, dispatch] = useSession();
  const latest = useRef<Session>(s);
  latest.current = s;
  const handled = useRef(new Set<string>());
  const gen = useRef<number | null>(null);

  const say = useCallback((block: Block) => dispatch({ type: 'say', block }), [dispatch]);

  const startGeneration = useCallback((card: Card, line?: string) => {
    const d0 = directionOfCard(card);
    const label = d0?.level === 'art' ? 'Painting the four of you' : d0?.level === 'reimagine' ? 'Creating your holiday scene' : 'Creating your card';
    dispatch({ type: 'say', block: { kind: 'generating', label } });
    gen.current = window.setTimeout(() => {
      gen.current = null;
      dispatch({ type: 'createCard', card });
      const st = latest.current;
      if (!st.source) dispatch({ type: 'patch', patch: { source: 'photos' } });
      const p = card.photos[0] != null ? photoById(card.photos[0]!).alt : 'your photo';
      const d = directionOfCard(card);
      const words = st.source === 'draft' && (st.draftKeep?.greeting || st.draftKeep?.signature) ? 'with your own words. Your Canva card is unchanged.' : 'with a general greeting you can change.';
      const what = card.layout === 'collage' ? `six of your photos as a ${(d?.name ?? '').toLowerCase()} card`
        : d?.level === 'art' ? `the four of you as a ${(d.name).toLowerCase()}, from your photo “${p}”. Your original photo is kept`
        : d?.level === 'reimagine' ? `a ${(d.name).toLowerCase()} scene made from your photo “${p}”. Your original is kept`
        : `your photo “${p}” as a ${(d?.name ?? LOOKS[card.look].name).toLowerCase()} card`;
      dispatch({ type: 'replaceLast', kind: 'generating', block: { kind: 'card', text: line ? `${line} ${words.replace(/^with/, 'With')}` : `${card.layout === 'collage' ? 'Here are' : 'Here’s'} ${what}, ${words}` } });
    }, ms(2800));
  }, [dispatch]);

  // Answer each new message from Rachel once.
  useEffect(() => {
    const m = s.messages[s.messages.length - 1];
    if (!m || m.kind !== 'user' || handled.current.has(m.id)) return;
    handled.current.add(m.id);
    const st = latest.current;
    (async () => {
      const att = m.attachment;
      if (att?.kind === 'tab') {
        dispatch({ type: 'think', label: 'Reading the card in your Canva tab' });
        await wait(1900);
        dispatch({ type: 'patch', patch: { source: 'draft', draftKeep: null } });
        say({ kind: 'draft' });
        return;
      }
      if (att && att.photoIds.length) {
        if (!st.card && st.source === 'draft' && st.draftKeep) {
          dispatch({ type: 'think', label: `Looking through your ${att.photoIds.length} photos` });
          await wait(1800);
          dispatch({ type: 'setPick', pick: { photo: null, dir: null, all: false, done: false, chose: { photo: false, dir: false }, use: undefined } });
          say({ kind: 'photoChoice' });
          return;
        }
        if (att.photoIds.length === 1) {
          const card: Card = { photos: [att.photoIds[0]], adjust: DEFAULT_ADJUST, look: 'classic', layout: 'framed', frame: null, greeting: 'Happy Holidays', font: LOOKS.classic.font, size: 'M', ink: null, place: 'below', signature: '' };
          dispatch({ type: 'think', label: 'Looking at your photo' });
          await wait(1200);
          startGeneration(card);
          return;
        }
        dispatch({ type: 'think', label: `Looking through your ${att.photoIds.length} photos` });
        await wait(2400);
        // She described the card in her first message: remember it. A folder always starts with her choosing
        // the photos (Sherry, Dec 30); then Ace makes what she described from them. Picked files are already her choice.
        const asked = (!st.card && interpretIdea(m.text)) || undefined;
        if (att.kind === 'folder') {
          dispatch({ type: 'setPick', pick: { photo: null, dir: null, all: false, done: false, chose: { photo: false, dir: false }, use: undefined, idea: asked } });
          say({ kind: 'photoChoice' });
          return;
        }
        if (asked) {
          const av = availablePhotos(latest.current);
          const d = asked.map(directionById).find((x) => x && usable(x, av));
          if (d) { aceRef.current?.createWith(d.id, photoFor(d, av, null)!, undefined, `As you described: ${(d.story ?? d.name).replace(/^./, (c) => c.toLowerCase())}`); return; }
        }
        dispatch({ type: 'setPick', pick: { photo: null, dir: null, all: false, done: false, chose: { photo: false, dir: false }, use: undefined } });
        say({ kind: 'picks' });
        return;
      }
      // Text only
      dispatch({ type: 'think', label: 'Thinking' });
      await wait(1000);
      // With references selected on the web, "use this as inspiration" in Ace means those.
      if (st.inspo?.selected.length && !platformIn(m.text) && /\b(inspiration|inspired|similar|like (this|these|that)|from (this|that)|aesthetic|this one|that one|these)\b/i.test(m.text)) { dispatch({ type: 'think', label: null }); aceRef.current?.inspoCreate(m.text, true); return; }
      const cr = parseCreative(m.text);
      if (cr && (st.card || availablePhotos(st).length)) { creative(cr, st); return; }
      // Tasks that don't need her photos work from the first message too.
      if (!st.card && cr?.kind === 'bonus' && ['shopping', 'dinner', 'reminder'].includes(cr.id) && !/\bcards?\b/i.test(m.text.replace(/send (holiday )?cards/i, ''))) { dispatch({ type: 'think', label: null }); aceRef.current?.bonus(cr.id); return; }
      if (st.card) {
        const cmd = parse(m.text, st.card, m.part ?? st.selected);
        if (cmd.kind === 'edit') { dispatch({ type: 'think', label: null }); dispatch({ type: 'edit', change: cmd.change, note: cmd.note }); return; }
        if (cmd.kind === 'adjust') { dispatch({ type: 'think', label: null }); dispatch({ type: 'adjust', adjust: cmd.adjust, note: cmd.note }); return; }
        if (cmd.kind === 'decline') { say({ kind: 'text', text: cmd.text }); return; }
        if (cmd.kind === 'approve') { ace.share(); return; }
        if (cmd.kind === 'share') { ace.share(cmd.intent); return; }
        if (cmd.kind === 'directions') { say({ kind: 'looks' }); return; }
        if (cmd.kind === 'effects') {
          const first = st.card.photos.find((p) => p != null);
          if (first == null) { say({ kind: 'text', text: 'Add a photo first, and I can give it a holiday feel.' }); return; }
          say({ kind: 'effects', photo: first, effect: cmd.effect }); return;
        }
        if (!st.selected && ideaVersion(m.text, st)) return;
        say({ kind: 'text', text: st.selected
          ? `What would you like the ${st.selected === 'frame' ? 'design' : st.selected} to look like? For example “warmer”, “bigger” or “say ‘Warmest wishes’”.`
          : 'Tell me a little more: a style (“like a vintage postcard”), a setting (“in the snow”), a feeling (“more elegant”) or a change (“a bigger greeting”).' });
        return;
      }
      if (intentFor(m.text, false) === 'draft') { say({ kind: 'bringIn' }); return; }
      // Her own idea, typed while the directions are showing: Ace makes its closest take instead of asking again.
      if (st.photos.length > 1 && st.messages.some((x) => x.kind === 'picks') && ideaVersion(m.text, st)) return;
      if (st.photos.length > 1) { dispatch({ type: 'setPick', pick: { done: false } }); if (!st.messages.some((x) => x.kind === 'picks' && !st.pick.done)) say({ kind: 'picks' }); else say({ kind: 'text', text: 'Pick one of these, or describe the look you have in mind: a style, a setting or a feeling.' }); return; }
      // Out of scope: say so plainly and redirect, instead of asking for photos whatever she wrote.
      const aboutCard = /\b(cards?|photos?|pictures?|pics?|images?|holiday|christmas|hanukkah|greeting|family|design|make|create|style|frame)\b/i.test(m.text);
      if (!aboutCard) {
        // The re-prompt ladder: say so, then give an example, then offer the buttons. Never the same line twice.
        const prior = st.messages.slice(0, -1).filter((x) => x.kind !== 'user').reverse();
        const level = prior.findIndex((x) => !(x.kind === 'text' && /^(I can’t help with that here|For example, you can say)/.test(x.text)));
        const n = level < 0 ? prior.length : level;
        if (n >= 2) { say({ kind: 'needPhotos' }); return; }
        say({ kind: 'text', text: n === 1
          ? 'For example, you can say “a holiday card with our family photos, painted in watercolor”, or add your photos and I’ll suggest a few directions.'
          : 'I can’t help with that here. I’m set up to make your holiday card with you: tell me what you’d like it to look like, or add a few photos to start.' });
        return;
      }
      // Asked for photos already: don't repeat the same request; add something new.
      if (st.messages.slice(0, -1).reverse().find((x) => x.kind !== 'user')?.kind === 'needPhotos') { say({ kind: 'text', text: 'I’ll need a few photos to make it. Use Add photos or Choose a folder above, or drop them here. Nothing leaves your computer until you share the card.' }); return; }
      say({ kind: 'needPhotos' });
    })();
  }, [s.messages, dispatch, say, startGeneration]);

  // When every channel is sent or handed off, show where all 30 people stand.
  // A ref, not the message list: two triggers within the same moment (the last send, and "That's everyone")
  // would both see "not done yet" and post the ending twice.
  const ending = useRef(false);
  const hasDone = s.messages.some((m) => m.kind === 'done');
  useEffect(() => { if (!hasDone) ending.current = false; }, [hasDone]);
  const sayDone = useCallback(async () => {
    if (ending.current || latest.current.messages.some((m) => m.kind === 'done')) return;
    ending.current = true;
    await wait(400);
    // The outcome takes the place of the live status, so the end of the task reads as one message.
    dispatch({ type: 'say', block: { kind: 'done' } });
    await wait(1400);
    dispatch({ type: 'say', block: { kind: 'discover' } });
  }, [dispatch]);
  const maybeDone = useCallback(() => {
    setTimeout(() => {
      const st = latest.current;
      const ok = (['email', 'whatsapp', 'imessage'] as const).every((ch) => { const x = channelState(st, ch); return !x.ready.length && !x.todo.length; });
      if (!ok) return;
      // One app is finished: another app, or done.
      if (APPS_ALL.every((ch) => st.share.channels.includes(ch))) { sayDone(); return; }
      const ch = st.share.channels.at(-1)!;
      if (!st.messages.some((m) => m.kind === 'shareMore' && m.ch === ch)) dispatch({ type: 'say', block: { kind: 'shareMore', ch } });
    }, 50);
  }, [sayDone, dispatch]);

  /* ---------- Sharing: ask only what's missing, settle channel gaps in one decision ---------- */
  const base = (st: Session) => st.share.intent?.group ? CONTACTS.filter((c) => c.group === st.share.intent!.group).map((c) => c.id) : CONTACTS.map((c) => c.id);
  /** Her channel choice is stored; the plan follows once Ace also knows how personal it should be. */
  const buildPlan = (order: Channel[], reach: Reach) => {
    const channels = reach === 'available' ? withFallback(order) : order;
    dispatch({ type: 'share', share: { channels, reach, pending: [] } });
    const st = latest.current;
    continueShare({ ...st, share: { ...st.share, channels, reach, pending: [] } });
  };
  const checkCoverage = (order: Channel[]) => {
    const st = latest.current;
    const cv = coverage(order, base(st));
    if (!cv.elsewhere.length) { buildPlan(order, 'available'); return; }
    dispatch({ type: 'share', share: { pending: order } });
    say({ kind: 'coverage' });
  };
  // Who (her contacts, with permission) → how she reaches them → how personal → the plan.
  // Anything she already said is not asked again.
  const lead = useRef<string | null>(null);
  const continueShare = (st: Session) => {
    // One app at a time: where, then who in that app. Her contacts come only from the app she picks.
    if (lead.current) { say({ kind: 'text', text: lead.current }); lead.current = null; }
    if (st.share.channels.length) return;
    if (st.share.intent?.channel) { aceRef.current?.pickApp(st.share.intent.channel); return; }
    if (st.messages.at(-1)?.kind !== 'shareApp') say({ kind: 'shareApp' });
  };

  /** One WhatsApp chat, as a person would do it: search, open the chat, attach the card, add the caption. */
  const waChat = async (id: string, fast: boolean) => {
    const name = contactById(id).name;
    const step = fast ? 90 : 260;
    dispatch({ type: 'wa', wa: { current: id, step: 'search', query: '' } });
    await wait(step);
    const typed = fast ? [name.split(' ')[0], name] : [...name].map((_, i) => name.slice(0, i + 1));
    for (const q of typed) { dispatch({ type: 'wa', wa: { query: q } }); await wait(fast ? 70 : 45); }
    await wait(step);
    dispatch({ type: 'wa', wa: { step: 'chat', open: id, query: '' } }); await wait(step * 1.6);
    dispatch({ type: 'wa', wa: { step: 'attach' } }); await wait(step * 1.6);
    dispatch({ type: 'wa', wa: { step: 'caption' } }); await wait(step * 2);
  };
  const backToChat = (handoff = false) => {
    dispatch({ type: 'patch', patch: { tab: 'ace', aceView: 'chat', askAce: null, canvasOpen: false } });
    const ks = latest.current.messages.map((m) => m.kind);
    const st = latest.current;
    if ((handoff || channelState(st, 'imessage').ready.length) && ks.lastIndexOf('shareStatus') < ks.lastIndexOf('pickPeople')) say({ kind: 'shareStatus' });
    else maybeDone();
  };

  const aceRef = useRef<Ace | null>(null);
  /** Creative and follow-up requests from the chat. */
  /** A creative change comes back as a new version of the card, after a short beat (longer for new artwork). */
  /** Inspo updates come in quick succession (her message, Ace's reply, a search): keep the ref current. */
  const setInspo = (inspo: Session['inspo'], extra: Partial<Session> = {}) => {
    latest.current = { ...latest.current, ...extra, inspo };
    dispatch({ type: 'patch', patch: { ...extra, inspo } });
  };
  /** Ace types the query into the site's search box, then reads the results. */
  const runSearch = async (platform: Platform, query: string, o: { fresh?: boolean; like?: string[]; typed?: boolean }) => {
    const prev = latest.current.inspo;
    const base = { platform, query, typed: 0, stage: 'typing' as const, order: prev && !o.fresh ? prev.order : [], picks: [] as string[], selected: o.fresh || !prev ? [] : prev.selected, log: o.fresh || !prev ? [] : prev.log, busy: null };
    setInspo(base, { openTabs: [...new Set([...latest.current.openTabs, 'inspo' as const])], tab: 'inspo', askAce: 'inspo' });
    if (!o.typed) for (let i = 1; i <= query.length; i += 2) { await wait(40); setInspo({ ...latest.current.inspo!, typed: i }); }
    await wait(o.typed ? 500 : 700);
    const st = latest.current;
    const av = availablePhotos(st);
    const order = search(query, o.like);
    const picks = order.filter((id) => usable(directionById(refById(id).dir), av)).slice(0, 3);
    const n = order.length;
    const intro = o.like ? `Here are more like it, at the top of the page.` : `I found ${n} ideas for “${query}”. Select the ones you like, then tell me what to keep.`;
    setInspo({ ...st.inspo!, typed: query.length, stage: 'results', order, picks, log: [...st.inspo!.log, { from: 'ace', text: intro }] });
    document.querySelector('.inspo')?.scrollTo({ top: 0 });
  };
  const version = (change: Partial<Card>, note: string, line: string, d?: Direction) => {
    dispatch({ type: 'think', label: d?.effect ? (d.level === 'art' ? 'Painting your family' : 'Reimagining your photo') : 'Updating your card' });
    window.setTimeout(() => { dispatch({ type: 'think', label: null }); dispatch({ type: 'edit', change, note, result: line }); }, ms(d?.effect ? 1800 : 900));
  };
  /** Her own words → Ace's closest take, said plainly. False when nothing fits. */
  const ideaVersion = (text: string, st: Session) => {
    const ids = interpretIdea(text);
    if (!ids) return false;
    const av = availablePhotos(st);
    const ds = ids.map(directionById).filter((d) => usable(d, av));
    if (!ds.length) return false;
    const quote = text.trim().replace(/[.!]+$/, '');
    const fx = ds.find((d) => d.effect), frame = ds.find((d) => !d.effect && d.layout !== 'collage');
    if (st.card && fx && frame && ds.length === 2) {
      const { change, note } = combineChange(st, st.card, frame, fx);
      version(change, note, `My take on “${quote}”: the ${frame.name.toLowerCase()} with your ${fx.name.toLowerCase()}. Tell me what to change.`, fx);
      return true;
    }
    const asked = ds[0];
    const d = keepEveryone(asked, st.card?.photos.find((p) => p != null) ?? st.pick.photo);
    if (st.card) { const { change, note } = directionChange(st, st.card, d); version(change, note, `My take on “${quote}”: ${(d.story ?? d.name).replace(/^./, (c) => c.toLowerCase())} Tell me what to change.`, d); }
    else aceRef.current?.createWith(d.id, photoFor(d, av, st.pick.photo)!, undefined, `My take on “${quote}”: ${(d.story ?? d.name).replace(/^./, (c) => c.toLowerCase())}`);
    return true;
  };
  const creative = (cmd: Command, st: Session) => {
    dispatch({ type: 'think', label: null });
    const av = availablePhotos(st);
    if (cmd.kind === 'surprise') { if (st.card) { const pool = DIRECTIONS.filter((d) => usable(d, av) && d.id !== directionOfCard(st.card!)?.id); const d = pool.find((x) => x.level) ?? pool[0]; const { change, note } = directionChange(st, st.card, d); version(change, note, `Something different: ${d.name.toLowerCase()}. ${d.story}`, d); } else aceRef.current?.surprise(); return; }
    if (cmd.kind === 'builder') { say({ kind: 'builder', step: cmd.step }); return; }
    const show = (change: Partial<Card>, note: string, line?: string) => version(change, note, line ?? note);
    if (cmd.kind === 'combine') {
      if (!st.card) { say({ kind: 'text', text: 'Pick a first direction, and I can combine it with another.' }); return; }
      let ids = cmd.ids.map((id) => (id === 'storybook' && !usable(directionById('storybook'), av) ? 'watercolor' : id));
      if (ids.length < 2) {
        // "Combine these two styles": the current direction and the one before it.
        const cur = directionOfCard(st.card)?.id;
        const prev = [...st.past].reverse().map((c) => directionOfCard(c)?.id).find((id) => id && id !== cur);
        ids = [...new Set([...ids, cur, prev].filter(Boolean) as string[])];
      }
      const ds = ids.map(directionById);
      const fx = ds.find((d) => d.effect && usable(d, av));
      const frame = ds.find((d) => !d.effect && d.layout !== 'collage');
      if (!fx || !frame) {
        say({ kind: 'text', text: ds.some((d) => d.layout === 'collage') ? 'A year in review keeps six photos as they are, so it doesn’t combine with a painted or reimagined photo. Try the ribbon frame or the vintage postcard with the watercolor portrait.' : 'I combine one frame (ribbon, vintage postcard, snow globe, pine border or editorial) with one photo treatment (watercolor, winter wonderland or cozy cabin). Which two would you like?' });
        return;
      }
      const { change, note } = combineChange(st, st.card, frame, fx);
      show(change, note, `${frame.name} with your ${fx.name.toLowerCase()}. Your original photo is kept.`);
      return;
    }
    if (cmd.kind === 'refine') {
      if (!st.card) { say({ kind: 'text', text: 'Pick a first direction, and I’ll make a more refined version.' }); return; }
      const c = st.card;
      const plain = ['graphic', 'collage', 'polaroid', 'framed', 'full', 'split'].includes(c.layout ?? 'framed') && !LOOKS[c.look].frame && !c.effects?.[c.photos.find((p) => p != null) ?? -1];
      if (plain) { const { change } = directionChange(st, c, directionById('editorial')); show({ ...change, size: 'S' }, 'A more refined version.', 'A quieter take: one strong photo in black and white, with fine italic type.'); return; }
      show({ font: c.font === 'italic' ? 'serif' : 'italic', size: 'S', ink: null, frame: null, adjust: { ...c.adjust, overlay: null, glow: false } }, 'A more refined version.', 'A quieter take: finer type, more space and nothing extra.');
      return;
    }
    if (cmd.kind === 'inspiration') {
      if (/^https?:/.test(cmd.query)) { dispatch({ type: 'think', label: 'Reading the page you linked' }); window.setTimeout(() => say({ kind: 'inspiration', query: cmd.query }), ms(1400)); return; }
      aceRef.current?.findInspiration(cmd.text); return;
    }
    if (cmd.kind === 'variations') { if (st.card) say({ kind: 'variations' }); else say({ kind: 'text', text: 'Pick a direction first, and I’ll show you a few takes on it.' }); return; }
    if (cmd.kind === 'direction') {
      const d = directionById(cmd.id);
      if (!usable(d, av)) {
        const first = st.card?.photos.find((p) => p != null);
        if (cmd.id === 'storybook') {
          const w = directionById('watercolor');
          if (usable(w, av)) {
            if (st.card) { const { change, note } = directionChange(st, st.card, w); show(change, note, 'For a storybook feel: the four of you hand-painted in watercolor, framed by holly.'); } else aceRef.current?.createWith(w.id, photoFor(w, av, st.pick.photo)!);
            return;
          }
        }
        if (d.effect && first != null) { say({ kind: 'effects', photo: first, effect: d.effect }); return; }
        say({ kind: 'text', text: d.layout === 'collage' ? 'A year in review needs at least six photos. Add a few more, and I’ll make one.' : `I’ll keep your photo as it is for now. Try ${['ribbon', 'globe'].map((x) => directionById(x).name.toLowerCase()).join(' or a ')} instead.` });
        return;
      }
      const kept = keepEveryone(d, st.card?.photos.find((p) => p != null) ?? st.pick.photo);
      const why = kept !== d ? ` Your photo is wide, so I kept all four of you in a full wreath instead of the ${d.name.toLowerCase()} window.` : '';
      if (st.card) { const { change, note } = directionChange(st, st.card, kept); version(change, note, (kept.story ?? kept.name) + why, kept); }
      else aceRef.current?.createWith(kept.id, photoFor(kept, av, st.pick.photo)!);
      return;
    }
    if (cmd.kind === 'bonus') { aceRef.current?.bonus(cmd.id); return; }
  };

  const ace: Ace = useMemo(() => ({
    createCard: (mode) => {
      const st = latest.current;
      const top = recsFor(st)[0];
      // Whatever she didn't choose in the gallery, Ace fills in from its top recommendation, and says so.
      const chosePhoto = mode === 'chosen' && st.pick.photo != null;
      const choseDir = mode === 'chosen' && st.pick.dir != null;
      const photo = chosePhoto ? st.pick.photo! : top?.photos[0] ?? availablePhotos(st)[0];
      const dir = choseDir ? st.pick.dir! : top?.dir ?? 'traditional';
      const photos = !chosePhoto && !choseDir && top ? top.photos : undefined;
      dispatch({ type: 'setPick', pick: { photo, dir, done: true, chose: { photo: chosePhoto, dir: choseDir }, via: choseDir || chosePhoto ? 'own' : 'ace' } });
      startGeneration(cardFor(st, photo, directionById(dir), photos));
    },
    choosePhotos: async (ids) => {
      const st = latest.current;
      const photos = ids === 'recommended' ? LEAD_PHOTOS.map(([p]) => p).filter((p) => st.photos.includes(p)).slice(0, 4) : ids;
      if (!photos.length) return;
      dispatch({ type: 'setPick', pick: { photo: photos.length === 1 ? photos[0] : null, chose: { photo: photos.length === 1, dir: false }, use: { photos, by: ids === 'recommended' ? 'ace' : 'her' } } });
      // She already described the card: make exactly that from her photos.
      const idea = st.pick.idea?.map(directionById).find((x) => x && usable(x, photos));
      if (idea) {
        dispatch({ type: 'think', label: `Making your ${idea.name.toLowerCase()} card` });
        await wait(900);
        aceRef.current?.createWith(idea.id, photoFor(idea, photos, null)!, undefined, `As you described: ${(idea.story ?? idea.name).replace(/^./, (c) => c.toLowerCase())}`);
        return;
      }
      dispatch({ type: 'think', label: photos.length === 1 ? 'Trying a few directions on it' : `Trying a few directions with your ${photos.length} photos` });
      await wait(1300);
      if (st.pick.idea?.length) say({ kind: 'text', text: `I can’t make a ${directionById(st.pick.idea[0]).name.toLowerCase()} card from these photos. Here are three directions that suit them:` });
      say({ kind: 'picks' });
    },
    createFrom: (index) => {
      const st = latest.current;
      const r = recsFor(st)[index];
      if (!r) return;
      dispatch({ type: 'setPick', pick: { photo: r.photos[0], dir: r.dir, done: true, chose: { photo: false, dir: true }, via: 'rec' } });
      startGeneration(cardFor(st, r.photos[0], directionById(r.dir), r.photos));
    },
    findInspiration: async (text, platform, asked) => {
      // Ace opens Google Images or Pinterest in a tab and searches. The conversation comes along in Ask Ace.
      const st = latest.current;
      const p = platform ?? platformIn(text);
      const said = st.messages.some((m) => m.kind === 'user' && /christmas/i.test(m.text));
      const query = asked ?? queryFor(text, st.card ? directionOfCard(st.card)?.id ?? null : null, said);
      if (!p) { dispatch({ type: 'think', label: null }); say({ kind: 'whereToLook', query }); return; }
      dispatch({ type: 'think', label: null });
      say({ kind: 'text', text: `I’ll look on ${PLATFORM_NAME[p]} in a new tab. Pick what you like there, and I’ll bring it back here.` });
      await wait(900);
      await runSearch(p, query, { fresh: true });
    },
    inspoSearch: (query, like) => { const q = latest.current.inspo; if (q) void runSearch(q.platform, query, { like, typed: !like }); },
    toggleRef: (id) => {
      const q = latest.current.inspo;
      if (!q) return;
      const selected = q.selected.includes(id) ? q.selected.filter((x) => x !== id) : [...q.selected, id];
      const log = q.log.filter((m) => !m.text.startsWith('Your new card'));
      setInspo({ ...q, selected, log }, { askAce: 'inspo' });
    },
    askInspo: (text) => {
      const q = latest.current.inspo;
      if (!q || q.busy) return;
      const log = (from: 'me' | 'ace', t: string) => { const cur = latest.current.inspo!; setInspo({ ...cur, log: [...cur.log, { from, text: t }] }); };
      log('me', text);
      const t = text.toLowerCase();
      if (/\b(more|similar|others?) like (this|these|it|them|that)\b|\bfind (some )?more\b|\bsimilar ones\b/.test(t)) {
        const like = q.selected.length ? q.selected : q.picks.slice(0, 1);
        if (!like.length) { log('ace', 'Select one you like first, and I’ll find more like it.'); return; }
        const r = refById(like[0]);
        log('ace', `Looking for more like “${short(r.title)}”.`);
        void runSearch(q.platform, `${r.tags.slice(0, 3).join(' ')} holiday cards`.replace(/^./, (c) => c.toUpperCase()), { like });
        return;
      }
      const asked = t.match(/\b(?:search|look|find)\s+(?:for\s+)?(.{4,60})$/)?.[1];
      if (asked && !/inspiration|similar|this|that/.test(asked)) { void runSearch(q.platform, asked.replace(/[.?!]+$/, '').replace(/^./, (c) => c.toUpperCase()), {}); return; }
      if (!q.selected.length) { log('ace', 'Select one or more images on the page first. Click Select on the ones you like.'); return; }
      aceRef.current?.inspoCreate(text);
    },
    inspoCreate: async (text, inChat) => {
      const st = latest.current;
      const q = st.inspo;
      if (!q || !q.selected.length) return;
      if (inChat) setInspo({ ...q, log: [...q.log, { from: 'me', text }] });
      const refs = q.selected.map(refById);
      const t = text.toLowerCase();
      // "the ribbon from this one and the typography from that one": each clause names a part and a reference.
      const which = (c: string, i: number) => /\b(first|1|this one|left)\b/.test(c) ? 0 : /\b(second|2|that one|the other|right)\b/.test(c) ? 1 : /\b(third|3|last)\b/.test(c) ? 2 : i;
      let design: typeof refs[number] | undefined, typeR: typeof design, paletteR: typeof design;
      t.split(/\band\b|,|;|\bbut\b|\bwith\b/).forEach((c, i) => {
        const r = refs[Math.min(which(c, i), refs.length - 1)];
        if (/typograph|\btype\b|font|letter|script|words|text/.test(c)) typeR ??= r;
        else if (/colou?rs?|palette|tones/.test(c)) paletteR ??= r;
        else if (/ribbon|bow|frame|border|design|layout|illustrat|paint|scene|grid|collage|stamp|postcard|look|style|aesthetic|feel|wreath|ornament|vignette/.test(c)) design ??= r;
      });
      design ??= refs[0];
      if (refs.length > 1 && !typeR && design === refs[0] && !/\bonly\b/.test(t)) typeR = refs[1];
      const playful = /playful|fun\b|bolder|brighter|joyful|cheerful/.test(t);
      const av = availablePhotos(st);
      // The closest design she can have with her own photo: a reimagined scene falls back to the painted frame with the same mood.
      const NEAR: Record<string, string> = { winter: 'snowy', cabin: 'village', studio: 'classic', watercolor: 'botanical', storybook: 'botanical', globe: 'village', traditional: 'classic' };
      const order = [design.dir, NEAR[design.dir] ?? 'ribbon', 'ribbon'];
      const photoNow = cur0Photo(st);
      const d = [...order, 'traditional'].map(directionById).find((x) => x && usable(x, av) && frameOk(x, photoNow))!;
      const paper = ['arch', 'postcard', 'framed', 'editorial', 'polaroid', 'painted'].includes(d.layout ?? 'framed');
      const dark = (c?: string) => !!c && parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11 < 140;
      const patch: Partial<Card> = {};
      if (typeR) patch.font = typeR.font;
      const ink = paletteR?.ink ?? typeR?.ink ?? design.ink;
      // Painted frames have their own harmonized ink; a reference's color only applies when she asks for its colors.
      if (paper && dark(ink) && (!LOOKS[d.look].frame || paletteR)) patch.ink = ink!;
      if (playful) { patch.size = 'L'; if (!typeR) patch.font = d.fonts?.includes('bold') ? 'bold' : 'script'; if (paper) patch.ink = '#c8352f'; }
      const parts = [`${design.look} from “${short(design.title)}”`];
      if (typeR && typeR !== design) parts.push(`${typeR.type} from “${short(typeR.title)}”`);
      if (paletteR && paletteR !== design) parts.push(`${paletteR.palette} from “${short(paletteR.title)}”`);
      const swapped = d.id === 'traditional' && design.dir !== 'traditional' ? ' Your photo is wide, so a full wreath keeps all four of you in it.' : '';
      const line = `Inspired by ${parts.join(' and ')}${playful ? ', made more playful' : ''}. An original card with your photo${st.card ? ' and your words' : ''}.${swapped}`;
      const q2 = latest.current.inspo!;
      setInspo({ ...q2, busy: refs.length > 1 ? `Ace is reading your ${refs.length} references` : 'Ace is reading your reference', log: [...q2.log, { from: 'ace', text: 'Making your card in Ace…' }] });
      await wait(1400);
      const cur = latest.current;
      say({ kind: 'refs', ids: q.selected, platform: q.platform, text: inChat ? '' : text });
      setInspo({ ...cur.inspo!, busy: null, log: [...cur.inspo!.log.filter((m) => m.text !== 'Making your card in Ace…'), { from: 'ace', text: 'Your new card is in our conversation in Ace.' }] }, { tab: 'ace', aceView: 'chat', askAce: null, canvasOpen: false });
      if (cur.card) { const { change, note } = directionChange(cur, cur.card, d); version({ ...change, ...patch }, note, line, d); }
      else aceRef.current?.createWith(d.id, photoFor(d, av, cur.pick.photo)!, patch, line);
    },
    compareShops: async (product) => {
      // Ace visits each shop in one background tab, so she can watch or carry on.
      if (latest.current.shop?.product === product) return;
      const visited: string[] = [];
      for (const st of STORES) {
        dispatch({ type: 'patch', patch: { openTabs: [...new Set([...latest.current.openTabs, 'shop' as const])], shop: { store: st.id, product, visiting: true, cart: null, visited: [...visited] } } });
        await wait(1300);
        visited.push(st.id);
      }
      dispatch({ type: 'patch', patch: { shop: { store: latest.current.shop?.store ?? STORES[0].id, product, visiting: false, cart: null, visited } } });
    },
    createWith: (dir, photo, patch, line) => {
      const st = latest.current;
      const d = directionById(dir);
      if (st.card) {
        // A card exists: the new style applies to it, keeping her words.
        const { change, note } = directionChange(st, st.card, d);
        version({ ...change, ...patch }, note, d.story ?? d.name, d);
        return;
      }
      dispatch({ type: 'setPick', pick: { photo, dir, done: true, chose: { photo: true, dir: true }, via: 'own' } });
      startGeneration({ ...cardFor(st, photo, d), ...patch }, line);
    },
    surprise: () => {
      // Something she hasn't seen in the three picks: prefer an artistic or reimagined one.
      const st = latest.current;
      const av = availablePhotos(st);
      const seen = recsFor(st).map((r) => r.dir);
      const pool = DIRECTIONS.filter((d) => usable(d, av) && !seen.includes(d.id));
      const pick = pool.find((d) => d.level) ?? pool.find((d) => d.id === 'globe') ?? pool[0];
      if (!pick) return;
      const photo = photoFor(pick, av, st.pick.photo)!;
      say({ kind: 'text', text: `Let’s try something different: ${pick.name.toLowerCase()}.` });
      dispatch({ type: 'setPick', pick: { photo, dir: pick.id, done: true, chose: { photo: false, dir: false }, via: 'ace' } });
      startGeneration(cardFor(st, photo, pick));
    },
    bonus: (id) => { say({ kind: 'bonus', bonus: id }); },
    openBuilder: () => {
      if (latest.current.messages.at(-1)?.kind !== 'builder') say({ kind: 'builder' });
    },
    useDraft: async (keep) => {
      dispatch({ type: 'patch', patch: { draftKeep: keep } });
      const st = latest.current;
      if (!keep.photo && !st.photos.length) {
        say({ kind: 'text', text: keep.greeting || keep.signature ? 'Got it. I’ll use your words with new photos. Add a few, or share a folder.' : 'Starting fresh. Add a few family photos, or share a folder.' });
        say({ kind: 'needPhotos' });
        return;
      }
      dispatch({ type: 'think', label: 'Trying a few directions' });
      await wait(1400);
      dispatch({ type: 'setPick', pick: { photo: null, dir: null, all: false, done: false, chose: { photo: false, dir: false } } });
      say({ kind: 'picks' });
    },
    stop: () => {
      if (gen.current) { clearTimeout(gen.current); gen.current = null; }
      dispatch({ type: 'replaceLast', kind: 'generating', block: { kind: 'stopped' } });
      dispatch({ type: 'setPick', pick: { done: false } });
    },
    approve: () => ace.share(),
    share: (raw) => {
      const intent = raw && !(raw as { nativeEvent?: unknown }).nativeEvent ? (raw as ShareIntent) : undefined;
      let st = latest.current;
      // No separate approval: sharing saves this version to the Library. Edits stay possible until something is sent.
      if (!st.approved) { dispatch({ type: 'approve' }); window.dispatchEvent(new CustomEvent('ace-toast', { detail: 'Saved your card to your Library' })); }
      if (intent && Object.keys(intent).length) {
        const merged = { ...(st.share.intent ?? {}), ...intent };
        const touch = !st.share.touch && merged.message ? { message: merged.message, cards: !!merged.cards } : undefined;
        dispatch({ type: 'share', share: { intent: merged, ...(touch ? { touch } : {}) } });
        // Say back what she asked for, so nothing she already answered is asked again.
        const bits = [merged.group && `to ${merged.group === 'Family' ? 'your family' : `your ${merged.group.toLowerCase()}`}`, merged.channel && `on ${CHANNEL_NAME[merged.channel]}`,
          merged.message === 'personal' ? 'with a personal message for each person' : merged.message === 'shared' ? 'with one message for everyone' : merged.message === 'none' ? 'with just the card' : null,
          merged.cards && 'and personalized cards'].filter(Boolean);
        // Only say it back when she asked for more than the app: the picker's own heading already names the app.
        if (bits.length > 1) lead.current = `Got it: ${bits.join(', ')}.`;
        st = { ...latest.current, share: { ...latest.current.share, intent: merged, ...(touch ? { touch } : {}) } };
      }
      continueShare(st);
    },
    setTouch: (touch) => {
      dispatch({ type: 'share', share: { touch } });
      continueShare({ ...latest.current, share: { ...latest.current.share, touch } });
    },
    allowContacts: async () => {
      dispatch({ type: 'patch', patch: { contactsAccess: true } });
      dispatch({ type: 'think', label: 'Reading your contacts' });
      await wait(1400);
      continueShare({ ...latest.current, contactsAccess: true });
    },
    chooseChannels: async (order) => {
      const st = latest.current;
      if (st.share.reach === 'manual') { buildPlan(order, 'manual'); return; }
      checkCoverage(order);
    },
    pickApp: async (ch) => {
      const st = latest.current;
      // A new share starts with no one on it: Ace knows only who she picks.
      if (!st.share.channels.length) dispatch({ type: 'plan', plan: { recipients: [], channel: {}, msg: {}, message: '' } });
      dispatch({ type: 'share', share: { channels: [...st.share.channels.filter((x) => x !== ch), ch] } });
      dispatch({ type: 'think', label: `Writing a message for ${ch === 'email' ? 'your email' : ch === 'whatsapp' ? 'WhatsApp' : 'Messages'}` });
      await wait(700);
      say({ kind: 'pickPeople', ch });
    },
    openIn: (ch, d) => {
      const st = latest.current;
      const attach = d.attach ?? 'card';
      if (attach === 'card') {
        const note = d.note?.trim() || undefined;
        if ((st.card?.note || undefined) !== note || (st.approved && (st.approved.note || undefined) !== note)) {
          dispatch({ type: 'patch', patch: { card: st.card ? { ...st.card, note } : st.card, approved: st.approved ? { ...st.approved, note } : st.approved } });
        }
        dispatch({ type: 'plan', plan: { message: d.message } });
      }
            const touch = attach === 'card' ? { personal: !!d.personal, names: !!d.names } : attach === 'animated' ? { personal: false, names: false } : {};
      dispatch({ type: 'patch', patch: { compose: { ...st.compose, ...touch, ch, message: d.message, subject: d.subject ?? '', attach, videoSent: attach === 'video' ? null : st.compose.videoSent, picked: [], to: [], done: null }, canvasOpen: false, askAce: ch === 'email' ? 'mail' : ch === 'whatsapp' ? 'wa' : null } });
      if (ch === 'email') { dispatch({ type: 'patch', patch: { tab: 'mail' } }); dispatch({ type: 'mail', mail: { folder: 'inbox', open: null, stage: 'idle', confirm: false } }); }
      else if (ch === 'whatsapp') { dispatch({ type: 'patch', patch: { tab: 'wa' } }); dispatch({ type: 'wa', wa: { open: null, query: '', step: null, current: null, stage: 'idle' } }); }
      else dispatch({ type: 'patch', patch: { im: { ...st.im, stage: 'compose' } } });
    },
    cancelCompose: () => {
      const st = latest.current;
      dispatch({ type: 'patch', patch: { compose: { ...st.compose, ch: null, picked: [] }, askAce: null, ...(st.im.stage === 'compose' ? { im: { ...st.im, stage: 'idle' } } : {}) } });
    },
    sentIn: (ch, ids) => {
      const st = latest.current;
      const c = st.compose;
      if (ch === 'imessage') dispatch({ type: 'patch', patch: { im: { ...st.im, stage: 'idle' } } });
      if (c.attach === 'video') {
        const what = ch === 'imessage' ? 'Opened Messages with our-year.webm, for you to send there' : `Sent our-year.webm to ${ids.length} ${ch === 'email' ? (ids.length === 1 ? 'person' : 'people') + ' by email' : (ids.length === 1 ? 'chat' : 'chats') + ' on WhatsApp'}`;
        dispatch({ type: 'patch', patch: { compose: { ...c, ch: null, picked: [], videoSent: what, done: ch === 'imessage' ? null : { ch, n: ids.length } } } });
        if (ch === 'whatsapp' && ids[0]) dispatch({ type: 'wa', wa: { open: ids[0] } });
        return;
      }
      dispatch({ type: 'patch', patch: { compose: { ...c, ch: null, picked: [], done: ch === 'imessage' ? null : { ch, n: ids.length, ids } } } });
      if (ch === 'imessage') {
        dispatch({ type: 'share', share: { opened: [...(st.share.opened ?? []).filter((x) => x !== ch), ch] } });
      } else {
        // Someone she already reached in another app keeps that first record.
        const fresh = ids.filter((id) => !st.share.out[id] || st.share.out[id].st === 'ready');
        const channel = { ...st.plan.channel }, msg = { ...st.plan.msg }, personal = { ...st.plan.personal }, versions = { ...st.plan.versions };
        const card = st.approved ?? st.card;
        fresh.forEach((id) => {
          const p = contactById(id);
          channel[id] = ch;
          // A personal note opens with their name and uses her words. Nothing Ace doesn't know.
          if (c.personal) { msg[id] = 'personal'; personal[id] = c.message ? `Dear ${p.first},\n\n${c.message}` : personalMessage(p, card?.signature ?? ''); }
          else msg[id] = c.message ? 'shared' : 'none';
          if (c.names && card) versions[id] = { greeting: card.greeting, to: p.first, photo: null }; else delete versions[id];
        });
        dispatch({ type: 'plan', plan: { recipients: [...st.plan.recipients.filter((id) => !fresh.includes(id)), ...fresh], channel, msg, personal, versions, message: c.message } });
        dispatch({ type: 'share', share: { touch: { message: c.personal ? 'personal' : c.message ? 'shared' : 'none', cards: c.names } } });
        dispatch({ type: 'deliver', ids: fresh, ch, st: 'sent' });
        if (ch === 'whatsapp' && ids[0]) dispatch({ type: 'wa', wa: { open: ids[0], stage: 'sent' } });
        if (ch === 'email') dispatch({ type: 'mail', mail: { folder: 'sent', open: null, stage: 'sent' } });
      }
      const now = latest.current;
      const used = new Set([...now.share.channels, ch]);
      if (APPS_ALL.every((x) => used.has(x))) { sayDone(); return; }
      if (!now.messages.some((m) => m.kind === 'shareMore' && m.ch === ch)) dispatch({ type: 'say', block: { kind: 'shareMore', ch } });
    },
    sendTo: (ch, ids, message, opts) => {
      const st = latest.current;
      const channel = { ...st.plan.channel }, msg = { ...st.plan.msg }, email = { ...st.plan.email }, personal = { ...st.plan.personal }, versions = { ...st.plan.versions };
      const card = st.approved ?? st.card;
      ids.forEach((id) => {
        const c = contactById(id);
        channel[id] = ch;
        // A personal note opens with their name; it uses her words, or her own contact note. Nothing Ace doesn't know.
        if (opts?.personal) { msg[id] = 'personal'; personal[id] = message ? `Dear ${c.first},\n\n${message}` : personalMessage(c, card?.signature ?? ''); }
        else msg[id] = message ? 'shared' : 'none';
        if (opts?.names && card) versions[id] = { greeting: card.greeting, to: c.first, photo: null }; else delete versions[id];
        if (ch === 'email' && c.emails.length > 1 && !email[id]) email[id] = c.emails[0];
      });
      dispatch({ type: 'plan', plan: { recipients: [...st.plan.recipients.filter((id) => !ids.includes(id)), ...ids], channel, msg, email, personal, versions, message: message || st.plan.message } });
      dispatch({ type: 'share', share: { touch: { message: opts?.personal ? 'personal' : message ? 'shared' : 'none', cards: !!opts?.names } } });
      window.setTimeout(() => aceRef.current?.prepareAll(), 0);
    },
    chooseReach: (reach) => {
      const st = latest.current;
      if (reach === 'manual') { dispatch({ type: 'share', share: { reach: 'manual' } }); say({ kind: 'channels' }); return; }
      buildPlan(st.share.pending, reach);
    },
    prepareAll: async () => {
      // Ace works in each site, visibly. Email: drafts she sends herself. WhatsApp: one chat fully
      // prepared, then a pause for her confirmation. iMessage: handed to the Messages app.
      const st0 = latest.current;
      const email = channelState(st0, 'email').todo, wa = channelState(st0, 'whatsapp').todo, im = channelState(st0, 'imessage').todo;
      if (im.length) { dispatch({ type: 'deliver', ids: im, ch: 'imessage', st: 'ready' }); dispatch({ type: 'patch', patch: { im: { ...latest.current.im, stage: 'ready' } } }); }
      if (email.length) {
        dispatch({ type: 'patch', patch: { tab: 'mail', askAce: 'mail', canvasOpen: false } });
        dispatch({ type: 'mail', mail: { stage: 'preparing', prepared: 0, folder: 'drafts', open: null } });
        await wait(600);
        for (let i = 0; i < email.length; i++) { await wait(90); dispatch({ type: 'deliver', ids: [email[i]], ch: 'email', st: 'ready' }); dispatch({ type: 'mail', mail: { prepared: i + 1 } }); }
        dispatch({ type: 'mail', mail: { stage: 'ready' } });
        await wait(900);
        // Drafts only: she stays in Gmail to review and send them there.
        if (!wa.length) return;
      }
      if (wa.length) {
        dispatch({ type: 'patch', patch: { tab: 'wa', askAce: 'wa', canvasOpen: false } });
        dispatch({ type: 'wa', wa: { stage: 'preparing', prepared: 0, sent: 0, open: null, query: '', step: null, current: null } });
        await wait(700);
        await waChat(wa[0], false);
        dispatch({ type: 'deliver', ids: [wa[0]], ch: 'whatsapp', st: 'ready' });
        // Pause: nothing is sent until she confirms in Ask Ace.
        dispatch({ type: 'wa', wa: { stage: 'ready', step: 'review', prepared: 1 } });
        return;
      }
      backToChat(im.length > 0);
    },
    askOnPage: async (text) => {
      const st = latest.current;
      const log = [...st.ask.log, { from: 'me' as const, text }];
      dispatch({ type: 'ask', ask: { log } });
      const openId = st.tab === 'mail' ? st.mail.open : st.tab === 'wa' ? (st.wa.open ?? st.wa.current) : null;
      const req = parseRewrite(text, openId);
      await wait(600);
      if (!req) {
        dispatch({ type: 'ask', ask: { log: [...log, { from: 'ace', text: 'I can change the tone or length of your messages, for everyone or one person. Try “make all messages shorter and warmer”, “make this one more formal” or “add Merry Christmas to all of them”.' }] } });
        return;
      }
      if (req.scope === 'one' && req.who && (st.plan.msg[req.who] ?? 'none') === 'none') {
        dispatch({ type: 'ask', ask: { log: [...log, { from: 'ace', text: `${firstOf(req.who)} gets just the card, with no message. Add a message in the review first, and I can shape it.` }] } });
        return;
      }
      if (req.tone.noEmoji && !editableIds(st).some((id) => /\p{Extended_Pictographic}/u.test(messageFor(st, id) ?? ''))) {
        dispatch({ type: 'ask', ask: { log: [...log, { from: 'ace', text: 'None of your messages have emojis, so nothing needed to change.' }] } });
        return;
      }
      const ids = req.scope === 'one' && req.who ? [req.who] : req.scope === 'group' && req.group ? editableIds(st).filter((id) => contactById(id).group === req.group) : editableIds(st);
      if (!ids.length) { dispatch({ type: 'ask', ask: { log: [...log, { from: 'ace', text: 'There are no unsent messages left to change.' }] } }); return; }
      const undo = { message: st.plan.message, personal: st.plan.personal, msg: st.plan.msg };
      dispatch({ type: 'ask', ask: { busy: { done: 0, total: ids.length, label: req.label }, undo: null, flash: [] } });
      let sharedDone = false;
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const now = latest.current.plan;
        const mode = now.msg[id];
        if (req.scope !== 'all' && mode === 'shared') {
          // One person: their copy of the shared message becomes their own. Ace knows only what she wrote.
          dispatch({ type: 'plan', plan: { msg: { ...now.msg, [id]: 'personal' }, personal: { ...now.personal, [id]: rewrite(now.message, req.tone, firstOf(id)) } } });
        } else if (mode === 'shared') {
          if (!sharedDone) { dispatch({ type: 'plan', plan: { message: rewrite(now.message, req.tone, null) } }); sharedDone = true; }
        } else {
          const cur = messageFor(latest.current, id) ?? '';
          dispatch({ type: 'plan', plan: { personal: { ...now.personal, [id]: rewrite(cur, req.tone, firstOf(id)) } } });
        }
        dispatch({ type: 'ask', ask: { busy: { done: i + 1, total: ids.length, label: req.label }, flash: ids.slice(0, i + 1) } });
        await wait(ids.length > 1 ? 90 : 500);
      }
      const n = ids.length;
      const groupName = req.group === 'Family' ? 'your family' : req.group ? `your ${req.group.toLowerCase()}` : '';
      const onlyEmoji = req.tone.noEmoji && req.label === 'without emojis';
      const done = onlyEmoji ? (req.scope === 'one' ? `Removed the emojis from ${firstOf(ids[0])}’s message. Nothing has been sent.` : `Removed the emojis from ${req.scope === 'group' ? `the ${n} messages to ${groupName}` : `all ${n} messages`}. Nothing has been sent.`) : req.scope === 'group' ? `Made the ${n} messages to ${groupName} ${req.label}. Nothing has been sent.` : req.scope === 'one' ? `Made ${firstOf(ids[0])}’s message ${req.label}. Nothing has been sent.` : `Made all ${n} messages ${req.label}. Each keeps your sign-off. Nothing has been sent.`;
      const sentN = req.scope === 'one' ? 0 : st.plan.recipients.filter((id) => st.share.out[id] && st.share.out[id].st !== 'ready' && (req.scope !== 'group' || contactById(id).group === req.group)).length;
      const tail = sentN ? ` The ${sentN} already sent stay as they are.` : '';
      dispatch({ type: 'ask', ask: { busy: null, undo, log: [...latest.current.ask.log, { from: 'ace', text: done + tail }] } });
    },
    undoRewrite: () => {
      const u = latest.current.ask.undo;
      if (!u) return;
      dispatch({ type: 'plan', plan: u });
      dispatch({ type: 'ask', ask: { undo: null, flash: [], log: [...latest.current.ask.log, { from: 'ace', text: 'Undone. Your messages are back to how they were.' }] } });
    },
    sendChannel: async (ch) => {
      if (ch === 'whatsapp') {
        // She confirmed once for everyone on WhatsApp. Ace sends the prepared chat, then repeats for each person.
        const st = latest.current;
        const first = st.wa.current;
        const rest = channelState(st, 'whatsapp').todo.filter((id) => id !== first);
        dispatch({ type: 'wa', wa: { stage: 'sending', confirm: false, step: 'send' } });
        await wait(500);
        let sent = 0;
        if (first) { dispatch({ type: 'deliver', ids: [first], ch, st: 'sent' }); sent = 1; dispatch({ type: 'wa', wa: { sent, step: null } }); await wait(500); }
        for (const id of rest) {
          await waChat(id, true);
          dispatch({ type: 'wa', wa: { step: 'send' } }); await wait(220);
          dispatch({ type: 'deliver', ids: [id], ch, st: 'sent' }); sent++;
          dispatch({ type: 'wa', wa: { sent, prepared: sent, step: null } });
          await wait(200);
        }
        dispatch({ type: 'wa', wa: { stage: 'sent', step: null, query: '' } });
        maybeDone();
        return;
      }
      const ids = channelState(latest.current, ch).ready;
      dispatch({ type: 'mail', mail: { stage: 'sending', sent: 0, confirm: false, open: null } });
      for (let i = 0; i < ids.length; i++) { await wait(70); dispatch({ type: 'deliver', ids: [ids[i]], ch, st: 'sent' }); dispatch({ type: 'mail', mail: { sent: i + 1 } }); }
      dispatch({ type: 'mail', mail: { stage: 'sent', folder: 'sent' } });
      maybeDone();
    },
    stopWhatsApp: () => {
      // Leaving WhatsApp's media preview discards the attachment, so the prepared chat goes back to "not prepared".
      const st = latest.current;
      const out = { ...st.share.out };
      channelState(st, 'whatsapp').ready.forEach((id) => { delete out[id]; });
      dispatch({ type: 'share', share: { out } });
      dispatch({ type: 'wa', wa: { stage: 'idle', step: null, query: '', current: null, prepared: 0 } });
      backToChat();
    },
    backToChat: () => backToChat(),
    handoff: async () => {
      dispatch({ type: 'patch', patch: { im: { ...latest.current.im, stage: 'handoff' } } });
    },
    openInMessages: (id) => {
      dispatch({ type: 'patch', patch: { im: { ...latest.current.im, prompt: id } } });
    },
    confirmOpenMessages: () => {
      const st = latest.current;
      const id = st.im.prompt;
      if (!id) return;
      dispatch({ type: 'deliver', ids: [id], ch: 'imessage', st: 'handoff' });
      const left = channelState({ ...st, share: { ...st.share, out: { ...st.share.out, [id]: { ch: 'imessage', st: 'handoff' } } } }, 'imessage').ready.length;
      // The list stays open until she closes it.
      dispatch({ type: 'patch', patch: { im: { ...st.im, prompt: null } } });
      window.dispatchEvent(new CustomEvent('ace-toast', { detail: `Opened Messages for ${contactById(id).first}. Paste the message and attach the card there.` }));
      if (!left) maybeDone();
    },
    finish: () => { sayDone(); },
    animate: async () => {
      const st = latest.current;
      dispatch({ type: 'patch', patch: { discovery: { ...st.discovery, animate: 'used' } } });
      dispatch({ type: 'say', block: { kind: 'animating' } });
      await wait(2600);
      dispatch({ type: 'replaceLast', kind: 'animating', block: { kind: 'animated' } });
    },
  }), [dispatch, startGeneration, say, maybeDone, sayDone]);

  aceRef.current = ace;
  return <Ctx.Provider value={ace}>{children}</Ctx.Provider>;
}

export function useAce() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAce outside AceProvider');
  return v;
}
