/*
  Ace's chat (screenshots 05, 07 and 10). The conversation stays the
  foundation: the canvas and the sending plan open beside it, never instead of it.
*/
import { Fragment, useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, SendHorizontal, Wand2, X } from 'lucide-react';
import { IconButton } from '../ui/primitives';
import { useSession, type Message } from '../state/session';
import { AttachmentTile } from '../composer/AttachmentTile';
import * as B from './blocks';
import { Animated, Reminder } from './discovery';
import { EffectsMessage } from './effects';
import { completionFor } from './completions';
import { Builder, Inspiration, Variations } from './builder';
import { BonusMessage, DiscoveryMoment } from './bonus';
import { RefsMessage, WhereToLook } from './inspo';
import { MessageActions, type Action } from './MessageActions';
import { useAce } from '../flow/ace';
import { ShareDraft, ShareApp, ShareMore } from './shareApps';
import { IdleNudge } from './IdleNudge';

// Ace's quick actions, only where each makes sense. Questions and choices get none.
// Copy and read aloud are for words; a card already has Edit, Animate and Download, so only feedback.
// Schedule is for a finished task she may want again (next year's cards).
const ACTIONS: Partial<Record<string, Action[]>> = {
  text: ['copy', 'rate', 'read'],
  card: ['rate'],
  animated: ['rate'],
  planReady: ['copy', 'read'],
  done: ['copy', 'rate', 'schedule', 'read'],
};
import './chat.css';

const time = (t: number) => `Today, ${new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;

function lastIds(ms: Message[]) { const o: Record<string, string> = {}; ms.forEach((m) => { o[m.kind] = m.id; }); return o; }

function Block({ m, latest, stale }: { m: Message; latest: boolean; stale: boolean }) {
  switch (m.kind) {
    case 'user': return <B.UserMessage m={m} />;
    case 'text': return <B.AceText>{m.text}</B.AceText>;
    case 'needPhotos': return <B.NeedPhotos />;
    case 'bringIn': return <B.BringIn />;
    case 'picks': return <B.Picks latest={latest} />;
    case 'photoChoice': return <B.PhotoChoice latest={latest} />;
    case 'generating': return <B.Generating label={m.label} />;
    case 'builder': return <Builder latest={latest} mid={String(m.id)} initial={m.step} />;
    case 'bonus': return <BonusMessage id={m.bonus} />;
    case 'discover': return latest ? <DiscoveryMoment /> : null;  // only ever one
    case 'variations': return <Variations mid={String(m.id)} stale={stale} />;
    case 'whereToLook': return <WhereToLook mid={String(m.id)} query={m.query} stale={stale} />;
    case 'refs': return <RefsMessage ids={m.ids} platform={m.platform} text={m.text} />;
    case 'inspiration': return <Inspiration query={m.query} mid={String(m.id)} stale={stale} />;
    case 'stopped': return <B.Stopped />;
    case 'card': return <B.CardResult m={m} />;
    case 'draft': return <B.Reuse />;
    case 'looks': return <B.Directions mid={String(m.id)} stale={stale} />;
    case 'change': return <B.ChangeNote m={m} />;
    case 'approved': return <B.Approved />;
    case 'contactsAccess': return <B.ContactsAccess lead={m.lead} latest={latest} />;
    case 'planReady': return <B.PlanReady />;
    case 'touch': return <B.TouchQuestion latest={latest} />;
    case 'channels': return <B.ChannelsQuestion latest={latest} />;
    case 'shareApp': return <ShareApp latest={latest} />;
    case 'pickPeople': return <ShareDraft ch={m.ch} latest={latest} />;
    case 'shareMore': return <ShareMore ch={m.ch} latest={latest} />;
    case 'nudge': return <p className="msg-ace nudge">{m.text}</p>;
    case 'coverage': return <B.Coverage latest={latest} />;
    case 'shareStatus': return <B.ShareStatus />;
    case 'done': return <B.Done />;
    case 'animating': return <B.Generating label="Animating your card" />;
    case 'animated': return <Animated />;
    case 'effects': return <EffectsMessage photo={m.photo} effect={m.effect} latest={latest} />;
    case 'reminder': return <Reminder />;
  }
}

export function ChatView() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const lastOf = lastIds(s.messages);
  // Options she moved on from (she has said something since) stop being clickable.
  const lastUser = s.messages.map((m) => m.kind).lastIndexOf('user');
  const [text, setText] = useState('');
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Scroll to the latest meaningful response: a tall new message (a question, a card) opens at its top,
  // so its question is read first; anything shorter keeps the view at the bottom.
  const lastW = useRef(0);
  // When the canvas opened or closed: every scroll right after that is instant.
  const prevOpen = useRef(s.canvasOpen), toggledAt = useRef(0);
  if (prevOpen.current !== s.canvasOpen) { prevOpen.current = s.canvasOpen; toggledAt.current = performance.now(); }
  const toLatest = (instant: boolean) => {
    const el = log.current; if (!el) return;
    requestAnimationFrame(() => {
      // A width change (the canvas opened or closed) reflows the chat: settle at once, never an animated jump.
      const resized = lastW.current !== 0 && lastW.current !== el.clientWidth;
      lastW.current = el.clientWidth;
      const behavior = instant || resized || performance.now() - toggledAt.current < 800 || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      const items = el.querySelectorAll<HTMLElement>('.chat-col > .msg-ace, .chat-col > .msg-user, .chat-col > .change');
      const lastEl = items[items.length - 1];
      const lastMsg = s.messages[s.messages.length - 1];
      if (lastEl && lastMsg?.kind !== 'user' && lastEl.offsetHeight > el.clientHeight - 80) el.scrollTo({ top: lastEl.offsetTop - 16, behavior });
      else el.scrollTo({ top: el.scrollHeight, behavior });
    });
  };
  useEffect(() => toLatest(false), [s.messages.length, s.thinking, s.steps, s.card?.photos]); // eslint-disable-line react-hooks/exhaustive-deps
  // Opening or closing the canvas changes the chat's width: settle on the latest message at once, without an animated jump.
  useEffect(() => toLatest(true), [s.canvasOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = log.current; if (!el) return;
    // Keep the latest message in place when the pane is resized, if she was reading the latest.
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; if (el.scrollHeight - el.scrollTop - el.clientHeight < 400) toLatest(true); } });
    ro.observe(el);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Ace's floating chevron (screenshot 09) when she has scrolled up.
  const [below, setBelow] = useState(false);
  useEffect(() => {
    const el = log.current; if (!el) return;
    const f = () => setBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 160);
    f(); el.addEventListener('scroll', f, { passive: true });
    return () => el.removeEventListener('scroll', f);
  }, []);

  // Keep the view at the bottom as images arrive.
  useEffect(() => {
    const el = log.current; if (!el) return;
    const onLoad = (e: Event) => { if ((e.target as HTMLElement).tagName === 'IMG' && el.scrollHeight - el.scrollTop - el.clientHeight < 400) el.scrollTop = el.scrollHeight; };
    el.addEventListener('load', onLoad, true);
    return () => el.removeEventListener('load', onLoad, true);
  }, []);

  const send = () => {
    const t = text.trim();
    if (!t && !s.attachment) return;
    dispatch({ type: 'draft', text: t });
    dispatch({ type: 'send', part: s.selected ?? undefined });
    setText('');
  };

  const ghost = completionFor(s, text);
  const picksOpen = s.messages.at(-1)?.kind === 'picks' && !s.pick.done;
  const placeholder = picksOpen ? 'Or describe your own idea: a style, a setting, a feeling…' : s.selected ? `Change the ${s.selected === "frame" ? "background or frame" : s.selected}…` : s.card ? 'Ask for a change, or a different idea…' : 'Ask a follow-up…';

  return (
    <section className="chat" aria-label="Conversation">
      <h1 className="chat-title">{s.chatTitle}</h1>
      <div className="chat-log" ref={log}>
        <div className="chat-col">
          {s.messages[0] && <p className="chat-time">{time(s.messages[0].at)}</p>}
          <IdleNudge />
          {s.messages.map((m, i) => {
            const show = ACTIONS[m.kind];
            const actions = show && !(m.kind === 'card' && (m.snap || m.undone)) && !(s.thinking && i === s.messages.length - 1);
            const prompt = [...s.messages.slice(0, i)].reverse().find((x) => x.kind === 'user' && x.text) as Extract<typeof m, { kind: 'user' }> | undefined;
            return <Fragment key={m.id}><Block m={m} latest={m.id === lastOf[m.kind]} stale={i < lastUser} />{actions && <MessageActions show={show} prompt={m.kind === 'done' ? 'Help me make our holiday card with this year’s family photos' : prompt?.text ?? ''} />}</Fragment>;
          })}
          {s.thinking && <p className="thinking" role="status"><span /><span /><span /><em>{s.thinking}…</em></p>}
          {!s.thinking && <B.Suggestions />}
        </div>
      </div>
      {below && <button type="button" className="chat-down" aria-label="Scroll to the latest message" onClick={() => log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' })}><ChevronDown /></button>}
      <div className="chat-composer">
        {(s.attachment || s.selected || (picksOpen && !text)) && (
          <div className="chat-composer-top">
            {s.attachment && <AttachmentTile attachment={s.attachment} onRemove={() => dispatch({ type: 'detach' })} />}
            {picksOpen && !text && !s.attachment && <button type="button" className="ctx-help" onClick={ace.openBuilder}><Wand2 aria-hidden="true" />Help me describe it</button>}
            {s.selected && (
              <span className="ctx-chip">Editing: {s.selected === "frame" ? "background and frame" : s.selected}
                <button type="button" aria-label="Stop editing this part" onClick={() => dispatch({ type: 'select', part: null })}><X /></button>
              </span>
            )}
          </div>
        )}
        <div className="chat-composer-row">
          <IconButton label="Add photos and files" onClick={() => dispatch({ type: 'openPicker', mode: 'files', for: 'composer' })}><Plus /></IconButton>
          <span className="chat-input-wrap">
            <input ref={input} aria-label="Message Ace" placeholder={placeholder} value={text} aria-describedby={ghost ? 'chat-ghost-hint' : undefined}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.key === 'Tab' || e.key === 'ArrowRight') && ghost && input.current?.selectionStart === text.length) { e.preventDefault(); setText(text + ghost); return; }
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (e.nativeEvent.isComposing || e.keyCode === 229) return; send(); }
              }} />
            {ghost && <span className="chat-ghost" aria-hidden="true"><span>{text}</span>{ghost}</span>}
            {ghost && <span id="chat-ghost-hint" className="sr-only">Suggestion: {text + ghost}. Press Tab to accept.</span>}
          </span>
          {ghost && <kbd className="chat-tab">Tab</kbd>}
          <button type="button" className="chat-send" aria-label="Send" disabled={!text.trim() && !s.attachment} onClick={send}><SendHorizontal /></button>
        </div>
      </div>
      <p className="chat-disclaimer">Ace can make mistakes. Check important info.</p>
    </section>
  );
}
