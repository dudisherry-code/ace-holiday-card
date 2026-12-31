import { variants } from '../data/effects';
import { LOOKS } from '../data/looks';
import { FRAMES, fits, type FrameId } from '../card/frames';
/*
  The conversation's building blocks. Ace's observed patterns (question card
  with Skip, recap box, generating placeholder, image result with controls,
  suggestion pills) are extended with proposed ones (photo picks with reasons,
  looks on her photo, next step, change notes, permission cards).
*/

import { PART } from './completions';
import { Check, Download, FolderOpen, Images, Pencil, Play, Send, Undo2 } from 'lucide-react';
import { Button, Pill } from '../ui/primitives';
import { CardView } from '../card/CardView';
import { downloadCard } from '../card/exportPng';
import { useSession, type Message } from '../state/session';
import { useAce } from '../flow/ace';
import { nextStep } from '../flow/steps';
import { AttachmentTile } from '../composer/AttachmentTile';
import { anySent } from '../state/session';
import { directionOfCard } from '../data/directions';
export { Picks, PhotoChoice, Reuse, Directions } from './create';

export function useToast() {
  return (text: string) => window.dispatchEvent(new CustomEvent('ace-toast', { detail: text }));
}

/* ---------- Rachel's messages ---------- */
export function UserMessage({ m }: { m: Extract<Message, { kind: 'user' }> }) {
  return (
    <div className="msg-user">
      {m.attachment && <AttachmentTile attachment={m.attachment} />}
      {m.part && <span className="ctx-chip">Editing: {m.part === "frame" ? "design" : m.part}</span>}
      {m.text && <p className="bubble">{m.text}</p>}
    </div>
  );
}

export function AceText({ children }: { children: React.ReactNode }) {
  return <div className="msg-ace"><p>{children}</p></div>;
}

/* ---------- Asking for photos or the draft ---------- */
export function NeedPhotos() {
  const [, dispatch] = useSession();
  return (
    <div className="msg-ace">
      <p>I’d love to help. Add a few family photos, or share a whole folder and I’ll suggest the ones that would work best.</p>
      <div className="row-actions">
        <Button icon={<FolderOpen />} onClick={() => dispatch({ type: 'openPicker', mode: 'folder', for: 'slot' })}>Choose a folder</Button>
        <Button icon={<Images />} onClick={() => dispatch({ type: 'openPicker', mode: 'files', for: 'slot' })}>Add photos</Button>
      </div>
    </div>
  );
}

export function BringIn() {
  const [s, dispatch] = useSession();
  if (!s.openTabs.includes('foldline')) return (
    <div className="msg-ace">
      <p>Happy to build on what you already have. Where did you start it? Open the card in a tab and click Ask Ace there. I’ll bring over your photo and words, and the original stays as it is.</p>
      <div className="row-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'patch', patch: { tab: 'foldline', askAce: 'foldline' } })}>Open my card in a new tab</Button>
      </div>
    </div>
  );
  return (
    <div className="msg-ace">
      <p>I can see a holiday card in your Canva tab. Want to build on it? I’ll reuse your photo and words, and your Canva card stays as it is.</p>
      <div className="row-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'patch', patch: { tabPermission: 'askAce' } })}>Bring it in</Button>
        <Button onClick={() => dispatch({ type: 'patch', patch: { tab: 'foldline' } })}>Show me the tab</Button>
      </div>
    </div>
  );
}

/* ---------- Generating (Ace's dotted placeholder) ---------- */
export function Generating({ label = 'Creating your card' }: { label?: string }) {
  const ace = useAce();
  return (
    <div className="msg-ace">
      <div className="generating" role="status" aria-busy="true"><span className="sr-only">{label}</span></div>
      <div className="row-actions"><span className="muted">{label}…</span>{label === 'Creating your card' && <Button size="sm" onClick={ace.stop}>Stop</Button>}</div>
    </div>
  );
}
export function Stopped() {
  const ace = useAce();
  return <div className="msg-ace"><p>Stopped. Nothing was saved. Pick up whenever you like.</p><div className="row-actions"><Button onClick={() => ace.createCard('chosen')}>Create it again</Button></div></div>;
}

/* ---------- Answers, recapped the way Ace does (screenshot 10) ----------
   A question she has answered collapses into its question and answer, so the
   history stays readable and nothing stale stays clickable. */
export function Recap({ rows, intro }: { rows: [string, string][]; intro?: string }) {
  return (
    <div className="msg-ace">
      {intro && <p>{intro}</p>}
      <div className="recap">{rows.map(([q, a]) => <p key={q}><b>{/[?:]$/.test(q) ? q : `${q}:`}</b> {a}</p>)}</div>
    </div>
  );
}

/* ---------- The card in the chat ---------- */
export function CardResult({ m }: { m: Extract<Message, { kind: 'card' }> }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const toast = useToast();
  const text = m.text;
  if (!s.card) return null;
  if (m.undone) return <p className="change is-undone"><Undo2 aria-hidden="true" /><span>Undone. Back to the earlier version.</span></p>;
  if (m.snap) {
    // An earlier version: kept as it was, so the conversation stays true. One quiet way back.
    const snap = m.snap;
    return (
      <div className="msg-ace result-past">
        <CardView card={snap} width={300} label="Earlier version of the card" />
        {text && <p>{text}</p>}
        {!anySent(s) && <p className="result-past-meta">Earlier version · <button type="button" className="link" onClick={() => dispatch({ type: 'edit', change: snap, note: '', result: 'Back to this version.' })}>Use this one again</button></p>}
      </div>
    );
  }
  return (
    <div className="msg-ace">
      <div className="result">
        <button type="button" className="result-card" aria-label="Open the card to edit" onClick={() => dispatch({ type: 'patch', patch: { canvasOpen: true, workspace: 'card' } })}>
          <CardView card={s.card} width={460} />
        </button>
        <div className="result-ctl">
          <button type="button" onClick={() => dispatch({ type: 'patch', patch: { canvasOpen: true, workspace: 'card' } })}><Pencil /> Edit</button>
          <button type="button" onClick={ace.animate}><Play /> Animate</button>
        </div>
      </div>
      {text && <p>{text}</p>}
      {/* Sharing starts right here. No separate approval step: Share saves this version to the Library. */}
      {/* Share and Download are equal ways to finish: same size, side by side (Sherry, Dec 30). */}
      <div className="share-row result-share">
        {!anySent(s) && <Button icon={<Send />} onClick={() => ace.share()}>Share</Button>}
        <Button icon={<Download />} onClick={() => { downloadCard(s.card!); toast('Saved holiday-card.png to Downloads'); }}>Download</Button>
      </div>
    </div>
  );
}

/* ---------- Change note ---------- */
export function ChangeNote({ m }: { m: Extract<Message, { kind: 'change' }> }) {
  const [s, dispatch] = useSession();
  const latest = s.past.length === m.hist && !m.undone;
  return (
    <p className={`change${m.undone ? ' is-undone' : ''}`}>
      {m.undone ? <Undo2 aria-hidden="true" /> : <Check aria-hidden="true" />}
      <span>{m.undone ? `Undone: ${m.text.replace(/ Everything else kept\.| Photos? and words kept\.| Faces and everything else kept\.| Everyone stays exactly as they are\./, '')}` : m.text}</span>
      {latest && !s.approved && <button type="button" className="link" onClick={() => dispatch({ type: 'undo' })}>Undo</button>}
    </p>
  );
}

/* ---------- Suggestions: Ace's own pattern (screenshot 12) ----------
   A "Suggestions" label and prompt pills. The first pill is the one proactive
   recommendation (flow/steps.ts); the others are creative prompts that go into
   the conversation as if she had typed them. No boxes, no dismiss buttons:
   ignoring them is enough. */
const FIT_FRAMES: Record<string, FrameId> = { vintage: 'vintage-postcard', ribbon: 'ribbon-scallop', village: 'night-village', snowy: 'winter-landscape', classic: 'classic-green', botanical: 'watercolor-foliage' };
export function Suggestions() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  if (!s.card || s.approved) return null;
  const last = s.messages[s.messages.length - 1];
  if (last && ['looks', 'generating', 'animating', 'builder', 'effects', 'picks', 'touch', 'channels'].includes(last.kind)) return null;
  const say = (text: string) => { dispatch({ type: 'draft', text }); dispatch({ type: 'send' }); };
  // With a part selected on the canvas, suggestions are only about that part.
  if (s.selected && s.canvasOpen) {
    const usedP = new Set(s.messages.filter((m) => m.kind === 'user').map((m) => (m as { text?: string }).text));
    // For a painted frame, photo suggestions are about placing her photo in its window (curated, Dec 31).
    const partList = s.selected === 'photo' && s.card && LOOKS[s.card.look].frame ? ['Move us a little to the left', 'Move us a little to the right', 'Zoom in a little', 'Make it black and white'] : PART[s.selected];
    const forPart = partList.filter((t) => !usedP.has(t) && !(s.selected === 'signature' && !s.card?.signature && /Remove/.test(t))).slice(0, 3);
    return forPart.length ? (
      <div className="suggest-pills" role="region" aria-label={`Suggestions for the ${s.selected === 'frame' ? 'background and frame' : s.selected}`}>
        <p className="q-label"><span>For the {s.selected === 'frame' ? 'background and frame' : s.selected}</span></p>
        <div className="pills">{forPart.map((t) => <Pill key={t} onClick={() => say(t)}>{t}</Pill>)}</div>
      </div>
    ) : null;
  }
  const step = nextStep(s);
  const mark = (id: string) => dispatch({ type: 'step', id, how: 'done' });
  const items: { label: string; run: () => void }[] = [];
  if (step) {
    const run: Record<string, () => void> = {
      effects: () => { mark('effects'); say('Reimagine our photo in a festive setting'); },
      collage: () => { mark('collage'); say('Make it a year in review'); },
      directions: () => { mark('directions'); say('Show me other styles'); },
      greet: () => { mark('greet'); dispatch({ type: 'select', part: 'greeting' }); },
      sign: () => { mark('sign'); dispatch({ type: 'select', part: 'signature' }); },
      animate: () => { mark('animate'); ace.animate(); },
      share: () => { mark('share'); ace.share(); },
    };
    items.push({ label: step.pill, run: run[step.id] });
  }
  const d = directionOfCard(s.card);
  // Curated with the assets: only suggestions Ace can truly make from this photo (a painted frame only if every face fits its window).
  const first = s.card.photos.find((p): p is number => p != null);
  const can = (id: string) => first != null && (FIT_FRAMES[id] ? fits(first, FRAMES[FIT_FRAMES[id]]) : true);
  const creative = [
    d?.level !== 'art' && first != null && variants(first, 'illustration').length > 0 && !Object.values(s.card.effects ?? {}).some((k) => /illustration|storybook/.test(k)) && 'Turn us into a watercolor portrait',
    d?.id !== 'vintage' && can('vintage') && 'Make it look like a vintage holiday postcard',
    'Find inspiration online',
    d?.id !== 'ribbon' && can('ribbon') && 'Keep our photo, add a hand-painted ribbon frame',
    d?.id !== 'village' && can('village') && LOOKS[s.card.look].frame && 'Put us under the stars, in a snowy village',
    'Create a more sophisticated version',
  ].filter(Boolean) as string[];
  const used = new Set(s.messages.filter((m) => m.kind === 'user').map((m) => (m as { text?: string }).text));
  creative.filter((t) => !used.has(t)).slice(0, step?.id === 'share' ? 2 : 3).forEach((t) => items.push({ label: t, run: () => say(t) }));
  // Sharing ideas only once the card itself is in good shape (the share step), never in the middle of creating.
  if (step?.id === 'share') items.push({ label: 'Personalize it for each person', run: () => ace.share({ cards: true }) });
  return (
    <div className="suggest-pills" role="region" aria-label="Suggestions">
      <p className="q-label"><span>Suggestions</span></p>
      <div className="pills">{items.slice(0, 4).map((x) => <Pill key={x.label} onClick={x.run}>{x.label}</Pill>)}</div>
    </div>
  );
}

export { Approved, Coverage, ContactsAccess, PlanReady, ShareStatus, Done, ShareSummary as Summary, TouchQuestion, ChannelsQuestion } from './share';
