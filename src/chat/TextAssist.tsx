/*
  Editing text with Ace's suggestions. A sparkle button next to a text field opens a
  short list of alternatives; picking one replaces the text (and can be undone like
  any edit). For messages, quick rewrites (warmer, shorter, ...) with Undo.
  Suggestions are offered, never applied for her.
*/
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, Undo2 } from 'lucide-react';
import { rewrite } from '../flow/rewrite';

export function AssistMenu({ label, options, onPick }: { label: string; options: string[]; onPick: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    setPos({ left: Math.min(r.left, window.innerWidth - 280), top: r.bottom + 6 });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    window.addEventListener('pointerdown', close); window.addEventListener('keydown', esc);
    requestAnimationFrame(() => menu.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus());
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <>
      <button ref={btn} type="button" className="assist-btn" aria-label={label} title={label} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}><Sparkles /></button>
      {open && createPortal(
        <div ref={menu} className="assist-menu" role="menu" aria-label={label} style={{ left: pos.left, top: pos.top }}>
          <p className="assist-h"><Sparkles aria-hidden="true" /> Suggestions from Ace</p>
          {options.map((o) => <button key={o} type="button" role="menuitem" onClick={() => { onPick(o); setOpen(false); }}>{o}</button>)}
        </div>, document.body)}
    </>
  );
}

const HOLIDAYS = /christmas|hanukkah|chanukah|kwanzaa|diwali|eid|new year/i;
/** Greeting alternatives: holiday-neutral, unless she already named a holiday. */
export function greetingIdeas(current: string): string[] {
  const named = current.match(HOLIDAYS)?.[0];
  const base = named && /christmas/i.test(named) ? ['Merry Christmas', 'Merry Christmas and a happy new year', 'Warmest Christmas wishes', 'Peace and joy this Christmas']
    : named && /hanukkah|chanukah/i.test(named) ? ['Happy Hanukkah', 'Chag Sameach', 'Wishing you a bright Hanukkah', 'Light and joy this Hanukkah']
    : ['Warmest wishes', 'Season’s greetings', 'Peace and joy', 'Joy to you and yours', 'Happy holidays', 'Happy new year'];
  return base.filter((g) => g.toLowerCase() !== current.trim().toLowerCase()).slice(0, 5);
}
export function signatureIdeas(current: string, first: string): string[] {
  return [`Love, ${first}`, `With love, ${first}`, `Warmly, ${first}`, `Love from all of us`, `Hugs, ${first}`].filter((x) => x !== current.trim());
}

const TONES: [string, Parameters<typeof rewrite>[1]][] = [['Warmer', { warmer: true }], ['Shorter', { shorter: true }], ['More formal', { formal: true }], ['More casual', { casual: true }]];

/** Quick rewrites for a message she wrote, with Undo. */
/** Starting points when the box is empty. Holiday-neutral, and nothing about her family that she hasn't said. */
const IDEAS = (sig: string): [string, string][] => [
  ['Warm and short', `Thinking of you this season. Love, ${sig}`],
  ['Grateful', `Thank you for being part of our year. Wishing you a warm and peaceful season. Love, ${sig}`],
  ['A little funny', `We got everyone to smile for one photo, so that’s our card this year! Happy holidays. Love, ${sig}`],
  ['New year wishes', `Wishing you health, joy and lots of good moments in the new year. Love, ${sig}`],
];

export function MessageAssist({ value, onChange, sig }: { value: string; onChange: (t: string) => void; sig?: string }) {
  const [prev, setPrev] = useState<string | null>(null);
  if (!value.trim() && prev == null) {
    if (!sig) return null;
    return (
      <div className="msg-assist" role="group" aria-label="Help me write">
        <span><Sparkles aria-hidden="true" /> Help me write</span>
        {IDEAS(sig).map(([l, t]) => <button key={l} type="button" className="pill suggest" onClick={() => onChange(t)}>{l}</button>)}
      </div>
    );
  }
  return (
    <div className="msg-assist" role="group" aria-label="Edit with Ace">
      <span><Sparkles aria-hidden="true" /> Edit with Ace</span>
      {TONES.map(([l, t]) => <button key={l} type="button" className="pill suggest" disabled={!value.trim()} onClick={() => { setPrev(value); onChange(rewrite(value, t, null)); }}>{l}</button>)}
      {prev != null && <button type="button" className="link msg-assist-undo" onClick={() => { onChange(prev); setPrev(null); }}><Undo2 aria-hidden="true" /> Undo</button>}
    </div>
  );
}
