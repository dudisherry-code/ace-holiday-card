/*
  Walkthrough mode. A presenter bar outside Ace's interface that drives the
  real prototype through SCENES: press Play once and watch the main journey,
  or step through it with Tab. Hidden in interactive mode, where nothing
  here listens to the keyboard.

  Position = (scene, steps completed in it). Next runs one step at reading
  pace. Previous, scene jumps and Restart rebuild the position from a fresh
  session by replaying earlier steps quickly, so the state always matches.
*/
import { useCallback, useEffect, useRef, useState } from 'react';
import { Captions, Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react';
import { Abort, hideCursor, makeDriver } from './driver';
import { SCENES } from './scenes';
import { setPace, setSpeed, speed } from './pace';
import './demo.css';

const PLAY_PACE = 0.45;   // simulated generation and preparing run at about half time
const REPLAY_PACE = 0.01; // earlier steps replay almost instantly
const DWELL = 4400;       // time to read a result before autoplay moves on
const SPEEDS = [0.75, 1, 1.5, 2];
const playPace = () => PLAY_PACE / speed();
/** Chapters of the main journey, as positions to jump to. */
const CHAPTERS = SCENES[0].steps.map((x, i) => ({ i, name: x.chapter })).filter((x) => x.name) as { i: number; name: string }[];

/** “Watch the walkthrough”: opens the bar and plays the main journey right away. */
export const openDemo = () => window.dispatchEvent(new CustomEvent('demo-mode', { detail: 'play' }));
const startsInDemo = () => new URLSearchParams(location.search).has('demo') || location.hash === '#demo';

export function DemoController() {
  // ?demo opens the bar paused (for presenting step by step); the menu and the notice autoplay.
  const [on, setOn] = useState<false | 'paused' | 'play'>(() => (startsInDemo() ? 'paused' : false));
  useEffect(() => {
    const f = (e: Event) => { const v = (e as CustomEvent<boolean | 'play'>).detail; setOn(v === 'play' ? 'play' : v ? 'paused' : false); };
    window.addEventListener('demo-mode', f);
    return () => window.removeEventListener('demo-mode', f);
  }, []);
  return on ? <DemoBar key={on} autoplay={on === 'play'} exit={() => setOn(false)} /> : null;
}

type Pos = { scene: number; done: number };

function DemoBar({ exit, autoplay }: { exit: () => void; autoplay: boolean }) {
  const pos = useRef<Pos>({ scene: 0, done: 0 });
  const token = useRef({ cancelled: false });
  const busy = useRef<null | 'step' | 'rebuild'>(null);
  const playing = useRef(false);
  const [, render] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const refresh = () => render((n) => n + 1);

  const fresh = () => { token.current.cancelled = true; token.current = { cancelled: false }; return token.current; };

  const rebuild = useCallback(async (scene: number, done: number) => {
    const tok = fresh();
    busy.current = 'rebuild'; setError(null); refresh();
    setPace(REPLAY_PACE); hideCursor();
    const d = makeDriver(tok, true);
    try {
      window.dispatchEvent(new CustomEvent('ace-reset', { detail: { keepFestive: true } }));
      await d.sleep(60);
      const sc = SCENES[scene];
      if (sc.setup) await sc.setup(d);
      for (let i = 0; i < done; i++) await sc.steps[i].run(d);
      pos.current = { scene, done };
      return true;
    } catch (e) {
      if (!(e instanceof Abort)) { setError(String((e as Error).message)); playing.current = false; }
      return false;
    } finally {
      if (token.current === tok) { busy.current = null; setPace(playPace()); refresh(); }
    }
  }, []);

  const runStep = useCallback(async () => {
    const { scene, done } = pos.current;
    const step = SCENES[scene].steps[done];
    const tok = fresh();
    busy.current = 'step'; setError(null); refresh();
    setPace(playPace());
    try {
      await step.run(makeDriver(tok, false));
      pos.current = { scene, done: done + 1 };
      return true;
    } catch (e) {
      if (!(e instanceof Abort)) { setError(String((e as Error).message)); playing.current = false; }
      return false;
    } finally {
      if (token.current === tok) { busy.current = null; refresh(); }
    }
  }, []);

  /** One meaningful interaction forward. Returns false at the very end. */
  const next = useCallback(async () => {
    const { scene, done } = pos.current;
    // Tab during a running step skips to its result.
    if (busy.current === 'step') return rebuild(scene, done + 1);
    if (busy.current) return true;
    if (done < SCENES[scene].steps.length) return runStep();
    return false;
  }, [rebuild, runStep]);

  const prev = useCallback(() => {
    playing.current = false;
    const { scene, done } = pos.current;
    if (busy.current === 'step') return rebuild(scene, done);
    if (done > 0) return rebuild(scene, done - 1);
    if (scene > 0) return rebuild(scene - 1, SCENES[scene - 1].steps.length);
    return rebuild(0, 0);
  }, [rebuild]);

  const play = useCallback(async () => {
    if (playing.current) return;
    playing.current = true; refresh();
    // Play runs the chosen path to its end: the main journey, or one alternative.
    if (pos.current.done === SCENES[pos.current.scene].steps.length) await rebuild(pos.current.scene, 0);
    while (playing.current) {
      const atEnd = pos.current.done === SCENES[pos.current.scene].steps.length;
      if (atEnd) break;
      const before = pos.current;
      const ok = await next();
      if (!ok || !playing.current) break;
      // Time to take in the result. Pausing stops the wait immediately.
      const step = SCENES[before.scene].steps[before.done];
      const end = performance.now() + (pos.current.done === 0 ? 1200 : step?.dwell ?? DWELL) / speed();
      while (playing.current && performance.now() < end) await new Promise((r) => setTimeout(r, 50));
    }
    playing.current = false; refresh();
  }, [next]);

  const pause = () => { playing.current = false; refresh(); };
  const jump = (v: string) => { playing.current = false; const [sc, st] = v.split(':').map(Number); rebuild(sc, st); };
  /** The timeline: a click goes to the start of that step and plays from there. */
  const seek = async (i: number) => { playing.current = false; if (await rebuild(pos.current.scene, i)) play(); };
  const [spd, setSpd] = useState(speed());
  const [captions, setCaptions] = useState(false); // notes on demand, so the bar stays minimal
  const changeSpeed = (v: number) => { setSpeed(v); setSpd(v); if (!busy.current || busy.current === 'step') setPace(playPace()); };

  // Start from a fresh session, and leave interactive mode as it was found.
  useEffect(() => {
    document.body.classList.add('demo-mode');
    rebuild(0, 0).then((ok) => { if (ok && autoplay) play(); });
    return () => {
      playing.current = false; token.current.cancelled = true;
      document.body.classList.remove('demo-mode');
      window.dispatchEvent(new CustomEvent('demo-ring', { detail: null }));
      setPace(1); hideCursor();
    };
  }, [rebuild]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tab and Shift+Tab move through the demo. Only while this bar exists.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); e.stopPropagation();
      if (e.shiftKey) prev(); else { playing.current = false; next(); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [next, prev]);

  const { scene, done } = pos.current;
  const sc = SCENES[scene];
  const shown = busy.current === 'step' ? sc.steps[done] : sc.steps[done - 1];
  const stepNo = busy.current === 'step' ? done + 1 : done;
  const atEnd = done === sc.steps.length;
  const selValue = scene === 0 ? `0:${[...CHAPTERS].reverse().find((c) => c.i <= Math.max(0, done - (busy.current === 'step' ? 0 : 1)))?.i ?? 0}` : `${scene}:0`;
  const isPlaying = playing.current;

  return (
    <>
      <Ring />
      <Cursor />
      {busy.current && <div className="demo-shield" aria-hidden="true" />}
      {captions && shown && !error && <p className="demo-caption" aria-hidden="true">{shown.note}</p>}
      <section className="demo-bar" aria-label="Walkthrough controls">
        <div className="demo-seek" role="group" aria-label="Steps">
          {sc.steps.map((st, i) => <button key={i} type="button" className={i < stepNo ? 'is-done' : ''} aria-label={`Play from step ${i + 1}: ${st.title}`} onClick={() => seek(i)}><span className="demo-tip">{i + 1}. {st.title}</span></button>)}
        </div>
        <div className="demo-transport">
          {isPlaying
            ? <button type="button" className="demo-play" onClick={pause} title="Pause" aria-label="Pause"><Pause /></button>
            : <button type="button" className="demo-play" onClick={play} title={atEnd ? 'Replay' : 'Play'} aria-label={atEnd ? 'Replay' : 'Play'}>{atEnd ? <RotateCcw /> : <Play />}</button>}
          <button type="button" onClick={prev} title="Previous step (Shift+Tab)" aria-label="Previous step"><SkipBack /></button>
          <button type="button" onClick={() => { playing.current = false; next(); }} disabled={atEnd} title="Next step (Tab)" aria-label="Next step"><SkipForward /></button>
        </div>
        <div className="demo-mid" aria-live="polite">
          <span className="demo-count">{stepNo}/{sc.steps.length}</span>
          <p className="demo-title" title={shown?.note}>
            {error ? 'Couldn’t continue. Restart or pick a chapter.'
              : busy.current === 'rebuild' ? 'Setting up…'
              : atEnd && !busy.current ? 'Finished'
              : shown ? shown.title
              : sc.title.replace(/^Alt · /, '')}
          </p>
          <span className="demo-sr">{shown && !error ? shown.note : ''}</span>
        </div>
        <div className="demo-right">
          <label className="demo-select" title="Chapter">
            <span className="demo-sr">Chapter</span>
            <select value={selValue} onChange={(e) => jump(e.target.value)}>
              <optgroup label="Main journey">{CHAPTERS.map((c) => <option key={c.i} value={`0:${c.i}`}>{c.name}</option>)}</optgroup>
              <optgroup label="Other paths">{SCENES.slice(1).map((x, i) => <option key={x.id} value={`${i + 1}:0`}>{x.title.replace(/^Alt · /, '')}</option>)}</optgroup>
            </select>
          </label>
          <label className="demo-select is-speed" title="Playback speed">
            <span className="demo-sr">Playback speed</span>
            <select value={spd} onChange={(e) => changeSpeed(Number(e.target.value))}>{SPEEDS.map((v) => <option key={v} value={v}>{v}×</option>)}</select>
          </label>
          <button type="button" className={captions ? 'is-on' : ''} aria-pressed={captions} onClick={() => setCaptions(!captions)} title="Captions" aria-label="Captions"><Captions /></button>
          <button type="button" onClick={() => { playing.current = false; rebuild(0, 0); }} title="Restart" aria-label="Restart"><RotateCcw /></button>
          <button type="button" className="demo-exit" onClick={exit} title="Exit to interactive mode" aria-label="Exit walkthrough"><X /></button>
        </div>
      </section>
    </>
  );
}

/** A presenter-colored ring that shows what the demo is about to click. */
function Ring() {
  const [el, setEl] = useState<Element | null>(null);
  const [box, setBox] = useState<DOMRect | null>(null);
  useEffect(() => {
    const f = (e: Event) => setEl((e as CustomEvent<Element | null>).detail);
    window.addEventListener('demo-ring', f);
    return () => window.removeEventListener('demo-ring', f);
  }, []);
  useEffect(() => {
    if (!el) { setBox(null); return; }
    let raf = 0;
    const tick = () => { setBox(el.getBoundingClientRect()); raf = requestAnimationFrame(tick); };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [el]);
  if (!box) return null;
  return <div className="demo-ring" aria-hidden="true" style={{ left: box.left - 5, top: box.top - 5, width: box.width + 10, height: box.height + 10 }} />;
}

/** A simulated pointer that glides to what the walkthrough is about to use, with a press on click. */
function Cursor() {
  const [c, setC] = useState<{ x: number; y: number; ms: number; click: number } | null>(null);
  useEffect(() => {
    const f = (e: Event) => {
      const d = (e as CustomEvent<{ x: number; y: number; ms: number; click: boolean } | null>).detail;
      setC((o) => (d ? { x: d.x, y: d.y, ms: d.ms, click: d.click ? (o?.click ?? 0) + 1 : o?.click ?? 0 } : null));
    };
    window.addEventListener('demo-cursor', f);
    return () => window.removeEventListener('demo-cursor', f);
  }, []);
  if (!c) return null;
  return (
    <div className="demo-cursor" aria-hidden="true" style={{ transform: `translate(${c.x}px, ${c.y}px)`, transitionDuration: `${c.ms}ms` }}>
      <svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l15 10.5-6.6 1.2 3.7 7.3-2.7 1.4-3.7-7.3L4 20z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
      {c.click > 0 && <span key={c.click} className="demo-press" />}
    </div>
  );
}
