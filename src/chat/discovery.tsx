/*
  Bonus: discovering more of Ace, in context and one at a time.
  - Bring your card to life: stands in for Ace's observed "Animate" control.
    Snow or lights are drawn over the card in a canvas, and a real WebM is
    recorded in the browser. The photo itself never moves or changes.
  - Reminder: Ace's existing Scheduled section. Scheduling is simulated.
  Both are optional, lead with the benefit and never block the main task.
*/
import { useEffect, useRef, useState } from 'react';
import { CardView } from '../card/CardView';
import { clipFor } from '../data/alive';
import { Bell, CalendarClock, Check, Download, Loader2, Pause, Pencil, Play, Send, X } from 'lucide-react';
import { Button, IconButton } from '../ui/primitives';
import { anySent, useSession, type Task } from '../state/session';
import { useToast } from './blocks';
import { useAce } from '../flow/ace';
import { allPhotos } from './create';
import { cardBitmap, drawFrame, EFFECT_NAME, EFFECT_NOTE, recordAlive, recordVideo, type Effect } from '../card/animate';

export function AnimateOffer({ onAnimate }: { onAnimate: () => void }) {
  const [s, dispatch] = useSession();
  const ace = useAce();
  if (s.discovery.animate === 'dismissed' || s.discovery.animate === 'used') {
    // One contextual idea at a time: once animation is settled, her photos' next use.
    const n = allPhotos(s).length;
    if (n < 6 || s.discovery.book === 'dismissed' || s.messages.some((m) => m.kind === 'bonus')) return null;
    return (
      <p className="discover">
        <span>Your {n} photos would also make a photo book of your year.</span>
        <button type="button" className="link" onClick={() => ace.bonus('book')}>See it</button>
        <IconButton label="No thanks" className="discover-x" onClick={() => dispatch({ type: 'patch', patch: { discovery: { ...s.discovery, book: 'dismissed' } } })}><X /></IconButton>
      </p>
    );
  }
  return (
    <p className="discover">
      <span>Bring your card to life: gentle snowfall or twinkling lights, as a short video you can send.</span>
      <button type="button" className="link" onClick={onAnimate}>Try it</button>
      <IconButton label="No thanks" className="discover-x" onClick={() => dispatch({ type: 'patch', patch: { discovery: { ...s.discovery, animate: 'dismissed' } } })}><X /></IconButton>
    </p>
  );
}

const videos = new Map<string, Blob>();

export function Animated() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const toast = useToast();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduced);
  const effect = (s.animEffect as Effect | null) ?? 'alive';
  const setEffect = (e: Effect) => dispatch({ type: 'patch', patch: { animEffect: e } });

  const [img, setImg] = useState<ImageBitmap | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const card = s.approved ?? s.card;
  const key = card ? JSON.stringify(card) + effect : '';

  useEffect(() => { if (card) cardBitmap(card).then(setImg); }, [card]);
  const clip = card ? clipFor(card) : undefined;

  useEffect(() => {
    const c = ref.current; if (!c || !img) return;
    const x = c.getContext('2d')!;
    let raf = 0; const t0 = performance.now();
    const draw = () => { drawFrame(x, img, playing ? (performance.now() - t0) / 1000 : 1.2, c.width, c.height, effect); if (playing) raf = requestAnimationFrame(draw); };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [img, playing, effect]);

  if (!card) return null;
  const download = async () => {
    let blob = videos.get(key);
    if (!blob && img) { setBusy(true); blob = (effect === 'alive' ? await recordAlive(card) : await recordVideo(img, effect)) ?? undefined; setBusy(false); if (blob) videos.set(key, blob); }
    if (!blob) { toast('This browser can’t record video. Your still card is still ready.'); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'holiday-card-animated.webm'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Saved holiday-card-animated.webm to Downloads');
  };
  const useVideo = s.share.format === 'video';
  // The animated card gets everything the still card has: Edit over it, then Share and Download as equals.
  return (
    <div className="msg-ace">
      <div className="result animated-result">
        <div className="animated">
          {effect === 'alive'
            ? <div className="alive-card"><CardView card={card} width="100cqw" label="Your card, with the photo brought to life" alive={{ clip, playing }} /></div>
            : <canvas ref={ref} width={800} height={img ? Math.round(800 * img.height / img.width) : 640} role="img" aria-label={`Your card with ${EFFECT_NAME[effect].toLowerCase()}`} />}
          <IconButton label={playing ? 'Pause' : 'Play'} className="animated-play" onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}</IconButton>
        </div>
        <div className="result-ctl">
          <button type="button" onClick={() => dispatch({ type: 'patch', patch: { canvasOpen: true, workspace: 'card' } })}><Pencil /> Edit</button>
        </div>
      </div>
      <div className="effect-chips" role="radiogroup" aria-label="Animation">
        {(Object.keys(EFFECT_NAME) as Effect[]).map((e) => <button key={e} type="button" role="radio" aria-checked={effect === e} className={`chip-btn${effect === e ? ' is-on' : ''}`} onClick={() => setEffect(e)}>{EFFECT_NAME[e]}</button>)}
      </div>
      <p>A 6-second loop. Your card stays exactly as it is; {EFFECT_NOTE[effect]}.</p>
      <div className="share-row result-share">
        {!anySent(s) && <Button icon={<Send />} onClick={() => { dispatch({ type: 'share', share: { format: 'video' } }); ace.share(); }}>Share</Button>}
        <Button icon={busy ? <Loader2 className="spin" /> : <Download />} disabled={busy} onClick={download}>{busy ? 'Making your video…' : 'Download'}</Button>
        {useVideo && <button type="button" className="link" onClick={() => { dispatch({ type: 'share', share: { format: 'image' } }); toast('You’ll share the still card. The animated one is still here.'); }}>Use the still card instead</button>}
      </div>
    </div>
  );
}

// December 1 before next year's holidays. In January, that's this year.
const defaultDate = () => { const n = new Date(); return `${n.getMonth() === 0 ? n.getFullYear() : n.getFullYear() + 1}-12-01`; };
const pretty = (d: string) => new Date(`${d}T09:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const REPEAT_LABEL: Record<Task['repeat'], string> = { yearly: 'Every year', once: 'Just once', daily: 'Daily', weekdays: 'Weekdays', weekly: 'Weekly', custom: 'Custom', hourly: 'Hourly' };
export const repeatLabel = (t: Task) => REPEAT_LABEL[t.repeat];

export function Reminder() {
  const [s, dispatch] = useSession();
  const [date, setDate] = useState(defaultDate());
  const [repeat, setRepeat] = useState<Task['repeat']>('yearly');
  const [open, setOpen] = useState(false);
  const set = s.scheduled.find((t) => t.id === 'cards-next-year');
  const dismiss = () => dispatch({ type: 'patch', patch: { discovery: { ...s.discovery, reminder: 'dismissed' } } });
  if (s.discovery.reminder === 'dismissed' && !set) return null;
  if (set) {
    return (
      <div className="msg-ace">
        <p className="ok"><Check aria-hidden="true" /> I’ll remind you on {pretty(set.date)}{set.repeat === 'yearly' ? ', and every year after that' : ''}. It’s in Scheduled, where you can change, pause or delete it.</p>
        <div className="row-actions"><Button size="sm" icon={<CalendarClock />} onClick={() => dispatch({ type: 'patch', patch: { aceView: 'scheduled', canvasOpen: false } })}>Open Scheduled</Button></div>
      </div>
    );
  }
  return (
    <div className="next" role="region" aria-label="Suggestion">
      <div className="next-head"><Bell aria-hidden="true" /><div>
        <b>Make next year’s holidays a little easier.</b>
        <small>Want me to remind you to create your holiday cards earlier next year? I’ll bring back this year’s card and your list.</small>
      </div><IconButton label="No thanks" className="next-x" onClick={dismiss}><X /></IconButton></div>
      {open ? (
        <form className="next-body rem-form" onSubmit={(e) => {
          e.preventDefault();
          dispatch({ type: 'patch', patch: { scheduled: [...s.scheduled, { id: 'cards-next-year', title: 'Create your holiday cards', date, repeat, paused: false, note: 'With this year’s card and your Holiday cards list' }], discovery: { ...s.discovery, reminder: 'used' } } });
        }}>
          <label className="rem-field"><span>Remind me on</span>
            <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="rem-field"><span>Repeat</span>
            <select value={repeat} onChange={(e) => setRepeat(e.target.value as Task['repeat'])}><option value="yearly">Every year</option><option value="once">Just once</option></select>
          </label>
          <div className="row-actions">
            <Button variant="primary" type="submit" disabled={!date}>Set reminder</Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div className="next-body">
          <Button variant="primary" onClick={() => setOpen(true)}>Remind me on {pretty(date).replace(/, \d{4}$/, '')}</Button>
          <Button variant="ghost" onClick={dismiss}>Not now</Button>
        </div>
      )}
    </div>
  );
}

export { pretty as prettyDate };
