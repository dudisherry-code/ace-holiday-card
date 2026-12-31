/*
  Ace's quick actions under each answer (as in Ace today): copy, feedback,
  schedule and read aloud. Schedule opens Ace's "New task" dialog and really
  adds the task to Scheduled; read aloud uses the browser's speech.
*/
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarClock, Clock, Copy, ThumbsDown, ThumbsUp, Volume2, VolumeX, X } from 'lucide-react';
import { useSession, type Task } from '../state/session';
import { FocusTrap } from '../ui/useModal';
import { useToast } from './blocks';

const textOf = (el: Element | null) => (el as HTMLElement | null)?.innerText.replace(/\n{2,}/g, '\n').trim() ?? '';

export type Action = 'copy' | 'rate' | 'schedule' | 'read';

export function MessageActions({ prompt, show }: { prompt: string; show: Action[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const [vote, setVote] = useState<'up' | 'down' | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [task, setTask] = useState(false);
  const msg = () => textOf(ref.current?.previousElementSibling ?? null).replace(/^(Edit|Animate)\s*/gm, '');
  useEffect(() => () => { if (speaking) window.speechSynthesis?.cancel(); }, [speaking]);

  const copy = async () => {
    const t = msg();
    try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    toast('Copied');
  };
  const speak = () => {
    const sy = window.speechSynthesis;
    if (!sy) return;
    if (speaking) { sy.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(msg());
    u.onend = () => setSpeaking(false);
    sy.cancel(); sy.speak(u); setSpeaking(true);
  };
  const rate = (v: 'up' | 'down') => { setVote(vote === v ? null : v); if (vote !== v) toast('Thanks for your feedback'); };

  return (
    <div className="msg-actions" ref={ref} role="toolbar" aria-label="Message actions">
      {show.includes('copy') && <button type="button" title="Copy" aria-label="Copy" onClick={copy}><Copy /></button>}
      {show.includes('rate') && <>
        <button type="button" title="Good response" aria-label="Good response" aria-pressed={vote === 'up'} className={vote === 'up' ? 'is-on' : ''} onClick={() => rate('up')}><ThumbsUp /></button>
        <button type="button" title="Bad response" aria-label="Bad response" aria-pressed={vote === 'down'} className={vote === 'down' ? 'is-on' : ''} onClick={() => rate('down')}><ThumbsDown /></button>
      </>}
      {show.includes('schedule') && <button type="button" title="Schedule" aria-label="Schedule" onClick={() => setTask(true)}><CalendarClock /></button>}
      {show.includes('read') && <button type="button" title={speaking ? 'Stop reading' : 'Read aloud'} aria-label={speaking ? 'Stop reading' : 'Read aloud'} aria-pressed={speaking} onClick={speak}>{speaking ? <VolumeX /> : <Volume2 />}</button>}
      {task && createPortal(<NewTask prompt={prompt} close={() => setTask(false)} />, document.body)}
    </div>
  );
}

const REPEATS: [Task['repeat'], string][] = [['daily', 'Daily'], ['weekdays', 'Weekdays'], ['weekly', 'Weekly'], ['custom', 'Custom'], ['hourly', 'Hourly'], ['once', 'Pick dates']];

/** Ace's "New task" dialog. */
export function NewTask({ prompt, close }: { prompt: string; close: () => void }) {
  const [s, dispatch] = useSession();
  const toast = useToast();
  const [name, setName] = useState('');
  const [run, setRun] = useState(prompt);
  const [repeat, setRepeat] = useState<Task['repeat']>('daily');
  const [h, setH] = useState('9');
  const [m, setM] = useState('00');
  const [pm, setPm] = useState(false);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const ok = name.trim() && run.trim();
  const save = () => {
    if (!ok) return;
    const date = new Date().toISOString().slice(0, 10);
    dispatch({ type: 'patch', patch: { scheduled: [...s.scheduled, { id: `task-${Date.now()}`, title: name.trim(), date, note: run.trim(), repeat, paused: false, time: `${h}:${m.padStart(2, '0')} ${pm ? 'PM' : 'AM'}` }] } });
    toast('Scheduled. You’ll find it in Scheduled.');
    close();
  };
  return (
    <div className="task-scrim" onMouseDown={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <FocusTrap><div className="task" role="dialog" aria-modal="true" aria-labelledby="task-h">
        <header className="task-head"><CalendarClock aria-hidden="true" /><h2 id="task-h">New task</h2><button type="button" className="task-x" aria-label="Close" onClick={close}><X /></button></header>
        <label className="task-field"><span>Name</span><input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Name your task" /></label>
        <label className="task-field"><span>Ace will run</span><textarea rows={2} value={run} onChange={(e) => setRun(e.target.value)} placeholder="e.g. Brief me on the top tech news, in 5 bullets with sources" /></label>
        <div className="task-field" role="radiogroup" aria-label="Repeat"><span>Repeat</span>
          <div className="task-chips">{REPEATS.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={repeat === v} className={repeat === v ? 'is-on' : ''} onClick={() => setRepeat(v)}>{l}</button>)}</div>
        </div>
        <div className="task-field"><span>Time</span>
          <div className="task-time">
            <span className="task-clock"><Clock aria-hidden="true" />
              <input aria-label="Hour" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, '').slice(0, 2))} /> :
              <input aria-label="Minutes" inputMode="numeric" value={m} onChange={(e) => setM(e.target.value.replace(/\D/g, '').slice(0, 2))} />
              <span className="task-ampm" role="group" aria-label="AM or PM"><button type="button" aria-pressed={!pm} className={!pm ? 'is-on' : ''} onClick={() => setPm(false)}>AM</button><button type="button" aria-pressed={pm} className={pm ? 'is-on' : ''} onClick={() => setPm(true)}>PM</button></span>
            </span>
            <span className="task-zone">{zone}</span>
          </div>
        </div>
        <button type="button" className="task-go" disabled={!ok} onClick={save}>Schedule</button>
      </div></FocusTrap>
    </div>
  );
}
