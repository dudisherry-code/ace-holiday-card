/*
  One session for the whole prototype: tabs, the conversation, the card and its
  undo history, the sending plan and the simulated mail account. Every screen
  reads from here, so choices persist across the homepage, chat, canvas, tabs
  and sharing.
*/
import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import type { FontId, LookId } from '../data/looks';
import type { MoodId, OverlayId } from '../card/art';
import type { LayoutId } from '../data/directions';
import type { EffectId } from '../data/effects';
import { CONTACTS, type Channel, type Group } from '../data/contacts';

/* ---------- Card ---------- */
export type PhotoAdjust = { zoom: number; x: number; y: number; light: number; warmth: number; glow: boolean; mood?: MoodId | null; overlay?: OverlayId | null };
export type Card = {
  photos: (number | null)[];      // one slot, or two for the Canva draft
  adjust: PhotoAdjust;
  look: LookId;
  frame: string | null;           // frame color override
  greeting: string;
  font: FontId;
  size: 'S' | 'M' | 'L';
  ink: string | null;             // greeting color override
  place: 'below' | 'over';
  signature: string;
  layout?: LayoutId;              // composition; framed when absent
  effects?: Record<number, string>; // photo layer: a generated holiday version per photo (asset key). The original is always kept.
  scale?: { greeting?: number; signature?: number }; // her manual resize, 1 = the direction's size
  bgImage?: string;               // her own background image (data URL), behind everything
  frameImage?: string;
  note?: string;                  // her short note on the card, added when she shares it            // her own frame (data URL, usually a PNG with a clear middle), over the card
};
export type Part = 'photo' | 'greeting' | 'signature' | 'frame';
export const DEFAULT_ADJUST: PhotoAdjust = { zoom: 1, x: 0, y: 0, light: 1, warmth: 0, glow: false, mood: null, overlay: null };

/* ---------- Conversation ---------- */
export type Attachment =
  | { kind: 'folder'; name: string; photoIds: number[] }
  | { kind: 'files'; photoIds: number[] }
  | { kind: 'tab'; title: string };

export type Block =
  | { kind: 'user'; text: string; attachment?: Attachment; part?: Part }
  | { kind: 'text'; text: string }
  | { kind: 'picks' }
  | { kind: 'photoChoice' }
  | { kind: 'generating'; label?: string }
  | { kind: 'builder'; step?: number }
  | { kind: 'bonus'; bonus: import('../flow/commands').BonusId }
  | { kind: 'variations' }
  | { kind: 'inspiration'; query: string }
  | { kind: 'whereToLook'; query: string }                                   // Google Images or Pinterest
  | { kind: 'refs'; ids: string[]; platform: import('../data/inspiration').Platform; text: string } // her references, brought back from the web
  | { kind: 'stopped' }
  | { kind: 'card'; text?: string; snap?: Card; hist?: number; undone?: boolean }  // snap: an earlier version, frozen
  | { kind: 'draft' }
  | { kind: 'slotPicks' }
  | { kind: 'looks' }
  | { kind: 'change'; text: string; hist: number; undone?: boolean }
  | { kind: 'approved' }
  | { kind: 'contactsAccess'; lead?: string }
  | { kind: 'planReady' }
  | { kind: 'touch' }
  | { kind: 'channels' }
  | { kind: 'shareApp' }
  | { kind: 'pickPeople'; ch: Channel }
  | { kind: 'shareMore'; ch: Channel }
  | { kind: 'nudge'; text: string }
  | { kind: 'coverage' }
  | { kind: 'shareStatus' }
  | { kind: 'needPhotos' }
  | { kind: 'bringIn' }
  | { kind: 'animating' }
  | { kind: 'animated' }
  | { kind: 'effects'; photo: number; effect: EffectId | null }
  | { kind: 'reminder' }
  | { kind: 'done' }
  | { kind: 'discover' };
export type Message = Block & { id: string; at: number };

/* ---------- Sending ---------- */
/** A per-person version: same design, only the text layers change. `to` is the dedication (their name). */
export type Version = { greeting: string; photo: number | null; to?: string };
export type MsgMode = 'none' | 'shared' | 'personal';
export type Plan = {
  recipients: string[];                       // included contact ids; everyone else is left out
  message: string;                            // the shared message
  personal: Record<string, string>;           // personal message text per contact
  versions: Record<string, Version>;          // personal card per contact
  email: Record<string, string>;              // chosen or added address
  channel: Record<string, Channel | null>;    // how each person gets it; null = no way yet
  msg: Record<string, MsgMode>;               // what goes with the card for each person
  later: string[];                            // she chose to sort these out later
  dismissed: string[];                        // Ace suggestions she said no to
};
/** Per person: what has actually happened, and on which channel. */
export type Delivery = { ch: Channel; st: 'ready' | 'sent' | 'handoff' };
export type Task = { id: string; title: string; date: string; note: string; repeat: 'yearly' | 'once' | 'daily' | 'weekdays' | 'weekly' | 'custom' | 'hourly'; paused: boolean; time?: string };
export type Touch = { message: 'none' | 'shared' | 'personal'; cards: boolean };
/** What she already said about sharing, read from her own words. Anything missing is asked; nothing is assumed. */
export type ShareIntent = { channel?: Channel; message?: Touch['message']; cards?: boolean; group?: Group };
/** How to handle people who aren't on her preferred channel. */
export type Reach = 'available' | 'only' | 'manual';
export type MailStage = 'idle' | 'preparing' | 'ready' | 'sending' | 'sent';
export type WaStep = 'search' | 'chat' | 'attach' | 'caption' | 'review' | 'send';

export type Inspo = {
  platform: import('../data/inspiration').Platform;
  query: string;
  typed: number;                     // characters Ace has typed into the search box so far
  stage: 'typing' | 'results';
  order: string[];                   // result ids, in page order
  picks: string[];                   // Ace's suggestions on the page, never preselected
  selected: string[];                // her selection, in the order she chose
  log: { from: 'me' | 'ace'; text: string }[];
  busy: string | null;
};
export type TabId = 'ace' | 'foldline' | 'mail' | 'wa' | 'shop' | 'inspo' | 'fb' | 'amazon';
export type PickerMode = 'files' | 'folder';

export type Session = {
  tab: TabId;
  openTabs: TabId[];                        // her first time in Ace: only Ace is open, other tabs open when needed
  aceView: 'home' | 'chat' | 'library' | 'scheduled';
  scheduled: Task[];
  discovery: { animate: 'offered' | 'used' | 'dismissed' | null; reminder: 'used' | 'dismissed' | null; book?: 'dismissed' };
  sidebarOpen: boolean;
  askAce: TabId | null;                     // Ask Ace panel open on this tab
  draft: string;
  attachment: Attachment | null;
  picker: { mode: PickerMode; for: 'composer' | 'slot' } | null;
  tabPermission: 'composer' | 'askAce' | null; // asking to read the Canva tab
  shop: { store: string; product: string; visiting: boolean; cart: string | null; visited: string[] } | null; // simulated gift shopping tab
  gift: { who: string | null; name: string; interest: string | null; pick: string | null } | null;     // her gift answers, kept across tabs
  fb: { text: string; audience: 'Friends' | 'Public' | 'Only me'; posted: boolean } | null;        // simulated Facebook post composer
  amazon: { pick: string; stage: 'item' | 'checkout' | 'placed' } | null; // simulated Amazon tab
  animEffect: string | null;                // the animation she picked, kept when she switches tabs
  present: { who: string | null; age: string | null; step: 1 | 2 | 'done' } | null; // her answers about who the present is for
  inspo: Inspo | null;              // simulated image search in a browser tab
  messages: Message[];
  thinking: string | null;
  chatTitle: string | null;
  photos: number[];                         // imported collection
  source: 'photos' | 'draft' | null;
  pick: { photo: number | null; dir: string | null; all: boolean; done: boolean; chose: { photo: boolean; dir: boolean }; via?: 'rec' | 'ace' | 'own'; use?: { photos: number[]; by: 'her' | 'ace' }; idea?: string[] };
  draftKeep: { photo: boolean; greeting: boolean; signature: boolean; design: boolean } | null; // what she reuses from Canva
  card: Card | null;
  past: Card[];
  future: Card[];
  canvasOpen: boolean;
  canvas: { base: Card | null; notes: string[] }; // the card when the canvas opened, and what changed since
  workspace: 'card' | 'plan';
  selected: Part | null;
  steps: { done: string[]; dismissed: string[] };
  approved: Card | null;                    // the card being shared: a snapshot taken by Share (no separate approval step)
  copy: boolean;                            // editing a copy after the shared card was sent
  contactsAccess: boolean;
  plan: Plan;
  mail: { stage: MailStage; prepared: number; sent: number; open: string | null; folder: 'inbox' | 'drafts' | 'sent'; confirm: boolean };
  /** WhatsApp Web, driven by Ace: the step it is on in the current chat, and what it has typed in search. */
  wa: { stage: MailStage; prepared: number; sent: number; open: string | null; confirm: boolean; step: WaStep | null; query: string; current: string | null };
  im: { stage: 'idle' | 'ready' | 'handoff' | 'handedOff' | 'compose'; prompt: string | null; copied: string | null };
  /** The draft Ace hands to an app: her message and subject. She picks who gets it in that app. */
  compose: { ch: Channel | null; message: string; subject: string; attach: 'card' | 'video' | 'animated'; videoSent: string | null; picked: string[]; personal: boolean; names: boolean; done?: { ch: Channel; n: number; ids?: string[] } | null; to?: string[] };
  /** Ask Ace on another site, continuing the holiday card conversation. */
  /** Style builder results, by message id: the prompt she used. */
  built: Record<string, string>;
  ask: { log: { from: 'me' | 'ace'; text: string }[]; busy: { done: number; total: number; label: string } | null; undo: Pick<Plan, 'message' | 'personal' | 'msg'> | null; flash: string[] };
  share: { touch: Touch | null; channels: Channel[]; format: 'image' | 'video'; out: Record<string, Delivery>; intent: ShareIntent | null; reach: Reach | null; pending: Channel[]; opened?: Channel[] };
};

export type Action =
  | { type: 'patch'; patch: Partial<Session> }
  | { type: 'draft'; text: string }
  | { type: 'openPicker'; mode: PickerMode; for?: 'composer' | 'slot' }
  | { type: 'closePicker' }
  | { type: 'attach'; attachment: Attachment }
  | { type: 'detach' }
  | { type: 'send'; part?: Part }
  | { type: 'say'; block: Block }
  | { type: 'replaceLast'; kind: Block['kind']; block: Block }
  | { type: 'think'; label: string | null }
  | { type: 'setPick'; pick: Partial<Session['pick']> }
  | { type: 'createCard'; card: Card }
  | { type: 'edit'; quiet?: boolean; change: Partial<Card> | ((c: Card) => Partial<Card>); note: string; step?: string; result?: string }  // result: a creative change, shown as a new version
  | { type: 'adjust'; quiet?: boolean; adjust: Partial<PhotoAdjust>; note: string; step?: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'step'; id: string; how: 'done' | 'dismissed' }
  | { type: 'select'; part: Part | null }
  | { type: 'approve' }
  | { type: 'plan'; plan: Partial<Plan> }
  | { type: 'mail'; mail: Partial<Session['mail']> }
  | { type: 'wa'; wa: Partial<Session['wa']> }
  | { type: 'ask'; ask: Partial<Session['ask']> }
  | { type: 'share'; share: Partial<Session['share']> }
  | { type: 'deliver'; ids: string[]; ch: Channel; st: Delivery['st'] }
  | { type: 'goHome'; fresh?: boolean }
  | { type: 'openChat' }
  | { type: 'reset' };

export const initialSession = (): Session => ({
  tab: 'ace',
  openTabs: ['ace'],
  shop: null,
  gift: null,
  fb: null,
  amazon: null,
  present: null,
  animEffect: null,
  inspo: null,
  aceView: 'home',
  scheduled: [],
  discovery: { animate: null, reminder: null },
  sidebarOpen: true,
  askAce: null,
  draft: '',
  attachment: null,
  picker: null,
  tabPermission: null,
  messages: [],
  thinking: null,
  chatTitle: null,
  photos: [],
  source: null,
  pick: { photo: null, dir: null, all: false, done: false, chose: { photo: false, dir: false } },
  draftKeep: null,
  card: null,
  past: [],
  future: [],
  canvasOpen: false,
  canvas: { base: null, notes: [] },
  workspace: 'card',
  selected: null,
  steps: { done: [], dismissed: [] },
  approved: null,
  copy: false,
  contactsAccess: false,
  plan: { recipients: CONTACTS.map((c) => c.id), message: '', personal: {}, versions: {}, email: {}, channel: {}, msg: {}, later: [], dismissed: [] },
  mail: { stage: 'idle', prepared: 0, sent: 0, open: null, folder: 'inbox', confirm: false },
  wa: { stage: 'idle', prepared: 0, sent: 0, open: null, confirm: false, step: null, query: '', current: null },
  im: { stage: 'idle', prompt: null, copied: null },
  compose: { ch: null, message: '', subject: '', attach: 'card', videoSent: null, picked: [], personal: false, names: false },
  built: {},
  ask: { log: [], busy: null, undo: null, flash: [] },
  share: { touch: null, channels: [], format: 'image', out: {}, intent: null, reach: null, pending: [] },
});

/** After an undo, the newest version still showing becomes live again. */
function unfreeze(ms: Message[]): Message[] {
  const live = ms.findIndex((m) => m.kind === 'card' && !m.snap && !m.undone);
  if (live >= 0) return ms;
  let i = -1; ms.forEach((m, k) => { if (m.kind === 'card' && !m.undone) i = k; });
  return i < 0 ? ms : ms.map((m, k) => (k === i && m.kind === 'card' ? { ...m, snap: undefined } : m));
}

let seq = 0;
const mid = () => `m${++seq}`;
const msg = (b: Block): Message => ({ ...b, id: mid(), at: Date.now() } as Message);

/** Freeze the card shown by earlier result messages, so history stays true. */
const freezeCards = (ms: Message[], card: Card | null) => ms.map((m) => (m.kind === 'card' && !m.snap && !m.undone && card ? { ...m, snap: card } : m));

function applyEdit(s: Session, next: Card, note: string, step?: string, quiet?: boolean, result?: string): Session {
  if (!s.card) return s;
  const past = [...s.past, s.card];
  return {
    ...s,
    card: next,
    past,
    future: [],
    // Canvas edits update the card directly (quiet) and are collected; closing the canvas posts them as one
    // new version. Any change asked for in the chat comes back at once as a new version, with all its options.
    messages: quiet ? s.messages : [...freezeCards(s.messages, s.card), msg({ kind: 'card', text: result ?? note, hist: past.length })],
    canvas: quiet ? { ...s.canvas, notes: [...s.canvas.notes, note] } : { base: next, notes: [] },
    steps: step ? { ...s.steps, done: [...new Set([...s.steps.done, step])] } : s.steps,
  };
}

/** Something has actually gone out. Only then does the shared card lock. */
export const anySent = (s: Session) => s.mail.sent > 0 || s.wa.sent > 0 || Object.values(s.share.out).some((d) => d.st === 'sent');
const PREPARED_NOTE = 'Your prepared messages now use this version of the card.';

function reducer(s: Session, a: Action): Session {
  const n = inner(s, a);
  // Opening the canvas: remember the card. Closing it after edits: the edited card comes back into the
  // conversation as a new version, in order; the earlier one stays as it was.
  if (!s.canvasOpen && n.canvasOpen) return { ...n, canvas: { base: n.card, notes: [] } };
  if (s.canvasOpen && !n.canvasOpen && n.card && n.canvas.notes.length) {
    const uniq = [...new Set(n.canvas.notes)];
    const text = `Your edited card. ${uniq.slice(-3).join(' ')}`;
    return { ...n, canvas: { base: null, notes: [] }, messages: [...freezeCards(n.messages, n.canvas.base ?? n.card), msg({ kind: 'card', text, hist: n.past.length })] };
  }
  return n;
}

function inner(s: Session, a: Action): Session {
  let n = reduce(s, a);
  // Sharing snapshots the card. Until anything is sent, edits keep that snapshot (and any drafts) up to date.
  if (n.card !== s.card && n.card && n.approved && !n.copy && !anySent(n)) {
    n = { ...n, approved: n.card };
    const prepared = n.mail.prepared > 0 || n.wa.prepared > 0;
    if (prepared && !n.messages.some((m) => m.kind === 'text' && m.text === PREPARED_NOTE)) n = { ...n, messages: [...n.messages, msg({ kind: 'text', text: PREPARED_NOTE })] };
  }
  // A tab opens the first time anything switches to it (Ace preparing mail, or Rachel opening her card).
  return n.openTabs.includes(n.tab) ? n : { ...n, openTabs: [...n.openTabs, n.tab] };
}

function reduce(s: Session, a: Action): Session {
  switch (a.type) {
    case 'patch': return { ...s, ...a.patch };
    case 'draft': return { ...s, draft: a.text };
    case 'openPicker': return { ...s, picker: { mode: a.mode, for: a.for ?? 'composer' } };
    case 'closePicker': return { ...s, picker: null };
    case 'attach': {
      const ids = a.attachment.kind === 'tab' ? [] : a.attachment.photoIds;
      return { ...s, attachment: a.attachment, picker: null, photos: ids.length ? [...new Set([...s.photos, ...ids])] : s.photos };
    }
    case 'detach': return { ...s, attachment: null };
    case 'send': {
      const text = s.draft.trim();
      if (!text && !s.attachment) return s;
      const block: Block = { kind: 'user', text, attachment: s.attachment ?? undefined, part: a.part };
      return {
        ...s, aceView: 'chat', tab: 'ace', draft: '', attachment: null,
        messages: [...s.messages, msg(block)],
        chatTitle: s.chatTitle ?? (/\bcards?\b/i.test(text) || !text ? 'Holiday card' : /dinner|menu|recipe/i.test(text) ? 'Holiday dinner' : /gift|present/i.test(text) ? 'Gifts for the family' : /remind/i.test(text) ? 'Yearly reminder' : 'Holiday card'),
      };
    }
    case 'say': return { ...s, thinking: null, messages: [...s.messages, msg(a.block)] };
    case 'replaceLast': {
      const i = s.messages.map((m) => m.kind).lastIndexOf(a.kind);
      if (i < 0) return { ...s, messages: [...s.messages, msg(a.block)] };
      const messages = [...s.messages];
      messages[i] = msg(a.block);
      return { ...s, thinking: null, messages };
    }
    case 'think': return { ...s, thinking: a.label };
    case 'setPick': return { ...s, pick: { ...s.pick, ...a.pick } };
    case 'createCard': return { ...s, card: a.card, past: [], future: [], messages: freezeCards(s.messages, s.card) };
    case 'edit': {
      if (!s.card) return s;
      const change = typeof a.change === 'function' ? a.change(s.card) : a.change;
      return applyEdit(s, { ...s.card, ...change }, a.note, a.step, a.quiet, a.result);
    }
    case 'adjust': {
      if (!s.card) return s;
      return applyEdit(s, { ...s.card, adjust: { ...s.card.adjust, ...a.adjust } }, a.note, a.step, a.quiet);
    }
    case 'undo': {
      if (!s.card || !s.past.length) return s;
      const hist = s.past.length;
      return {
        ...s, card: s.past[hist - 1], past: s.past.slice(0, -1), future: [s.card, ...s.future],
        messages: unfreeze(s.messages.map((m) => ((m.kind === 'change' || m.kind === 'card') && m.hist === hist ? { ...m, undone: true } : m))),
      };
    }
    case 'redo': {
      if (!s.card || !s.future.length) return s;
      const hist = s.past.length + 1;
      return {
        ...s, card: s.future[0], past: [...s.past, s.card], future: s.future.slice(1),
        messages: (() => { const ms = s.messages.map((m) => ((m.kind === 'change' || m.kind === 'card') && m.hist === hist ? { ...m, undone: false } : m)); const i = ms.findIndex((m) => m.kind === 'card' && m.hist === hist); return i < 0 ? ms : [...freezeCards(ms.slice(0, i), s.card), ...ms.slice(i)]; })(),
      };
    }
    case 'step': {
      const key = a.how;
      return { ...s, steps: { ...s.steps, [key]: [...new Set([...s.steps[key], a.id])] } };
    }
    case 'select': return { ...s, selected: a.part, canvasOpen: a.part ? true : s.canvasOpen, workspace: a.part ? 'card' : s.workspace };
    case 'approve': return { ...s, approved: s.card, selected: null };
    case 'plan': return { ...s, plan: { ...s.plan, ...a.plan } };
    case 'mail': return { ...s, mail: { ...s.mail, ...a.mail } };
    case 'wa': return { ...s, wa: { ...s.wa, ...a.wa } };
    case 'ask': return { ...s, ask: { ...s.ask, ...a.ask } };
    case 'share': return { ...s, share: { ...s.share, ...a.share } };
    case 'deliver': { const out = { ...s.share.out }; a.ids.forEach((id) => { out[id] = { ch: a.ch, st: a.st }; }); return { ...s, share: { ...s.share, out } }; }
    case 'goHome': return { ...s, tab: 'ace', aceView: 'home', canvasOpen: false, ...(a.fresh ? { draft: '', attachment: null } : {}) };
    case 'openChat': return s.messages.length ? { ...s, tab: 'ace', aceView: 'chat' } : s;
    case 'reset': return initialSession();
  }
}

const Ctx = createContext<[Session, Dispatch<Action>] | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const value = useReducer(reducer, undefined, initialSession);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession outside SessionProvider');
  return v;
}
