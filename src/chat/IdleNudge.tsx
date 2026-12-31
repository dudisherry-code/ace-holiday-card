/*
  If she's been idle for about two minutes on an open step, Ace adds one quiet line
  about what she can do next. Once per step, never while she types or Ace works,
  and never during the walkthrough. ?idle=<seconds> shortens the wait for testing.
*/
import { useEffect, useRef } from 'react';
import { useSession, type Session } from '../state/session';

const WAIT = (Number(new URLSearchParams(location.search).get('idle')) || 120) * 1000;

function nudgeFor(s: Session): string | null {
  const m = s.messages.at(-1);
  if (!m) return null;
  switch (m.kind) {
    case 'photoChoice': return 'Pick the photo you like most, or let me choose. You can change it later.';
    case 'needPhotos': return 'Whenever you’re ready, add a few photos or share a folder, and I’ll start from there.';
    case 'picks': case 'variations': return 'Take your time. You can pick one, let me choose, or describe the card you have in mind in your own words.';
    case 'card': return s.approved ? null : 'When it feels right, Share sends it by WhatsApp, Messages or email, or Download saves it. Or tell me anything you’d like to change.';
    case 'shareApp': return 'Pick the app you usually use to reach people. You can add another one afterwards.';
    case 'pickPeople': return 'Add a message if you like, then open the app. You choose who gets it there.';
    case 'shareMore': return 'If that’s everyone, you’re all set. Your card is saved in your Library.';
    case 'done': case 'discover': return 'Your photos can also become a photo book, a short video or an ornament. Only if you’d like.';
    default: return null;
  }
}

export function IdleNudge() {
  const [s, dispatch] = useSession();
  const done = useRef(new Set<string>());
  const last = s.messages.at(-1);
  const key = last?.id;
  const idle = !s.thinking && !s.draft.trim() && s.tab === 'ace';
  useEffect(() => {
    if (!key || !idle || done.current.has(key) || last?.kind === 'nudge') return;
    const text = nudgeFor(s);
    if (!text) return;
    let t = window.setTimeout(fire, WAIT);
    function fire() {
      if (document.querySelector('.demo-shield, .demo-bar [aria-label="Pause"]')) { t = window.setTimeout(fire, WAIT); return; }
      done.current.add(key!);
      dispatch({ type: 'say', block: { kind: 'nudge', text: text! } });
    }
    const reset = () => { window.clearTimeout(t); t = window.setTimeout(fire, WAIT); };
    const evs = ['pointerdown', 'keydown', 'wheel'] as const;
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => { window.clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, reset)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, idle]);
  return null;
}
