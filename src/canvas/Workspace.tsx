/*
  The card canvas (concept 7), beside the chat. Select a part to get its
  contextual toolbar. Each change touches one part, appears as a change note in
  the preview directly (no chat note for small canvas edits), and can be undone
  (⌘Z) or redone (⇧⌘Z). Esc deselects, then closes. Four parts only: photo
  (replace, crop, holiday effects), greeting (text, fonts that suit the
  direction), signature, and design (switch direction). Anything more advanced
  goes through the conversation.
*/
import { AssistMenu, greetingIdeas, signatureIdeas } from '../chat/TextAssist';
import { USER } from '../data/contacts';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Crop, Download, Eye, Frame, FolderOpen, ImageUp, Images, Minus, Plus, Redo2, Send, Trash2, Undo2, X } from 'lucide-react';
import { Button, IconButton, Pill } from '../ui/primitives';
import { CardView } from '../card/CardView';
import { downloadCard } from '../card/exportPng';
import { FONTS } from '../data/looks';
import { fontsFor } from '../data/directions';
import { anySent } from '../state/session';
import { availablePhotos } from '../chat/create';
import { photoById } from '../data/photos';
import { useSession, type Card, type Part } from '../state/session';
import { useAce } from '../flow/ace';
import { useToast } from '../chat/blocks';
import { Popover } from '../ui/Popover';
import './workspace.css';

/* When the canvas pane is narrow, secondary controls fold into one popover
   instead of wrapping or scrolling, so the toolbar stays a single short row. */
const Compact = createContext(false);

// Only what she would reasonably adjust by hand. Style, layout and frame changes are asked for in the conversation.
const PARTS: Part[] = ['photo', 'greeting', 'signature', 'frame'];
const LABEL: Record<Part, string> = { photo: 'Photo', greeting: 'Greeting', signature: 'Signature', frame: 'Background and frame' };
const SCALE_MIN = 0.5, SCALE_MAX = 2;

export function Workspace() {
  const [s, dispatch] = useSession();
  const ace = useAce();
  const toast = useToast();
  const stage = useRef<HTMLDivElement>(null);
  const refs = useRef<Partial<Record<Part, HTMLDivElement | null>>>({});
  const [width, setWidth] = useState(560);
  const [crop, setCrop] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => setCompact(el.clientWidth < 820));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const [compare, setCompare] = useState(false);
  const card = s.card!;
  // Editing stays open after Share until something is actually sent. Then she edits a copy.
  const locked = !!s.approved && anySent(s) && !s.copy;
  const sel = locked ? null : s.selected;

  // Fit the card to the stage.
  useLayoutEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => {
      // Painted frames are square, the other cards are 5:4.
      const tall = el.querySelector('.card.is-frame') ? el.clientHeight - 92 : (el.clientHeight - 170) * 1.25;
      setWidth(Math.max(300, Math.round(Math.min(el.clientWidth - 64, tall, 760))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [card]);

  useEffect(() => { setCrop(false); }, [sel]);

  // Keyboard: undo, redo, Esc, and arrows while cropping.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing && !locked) { e.preventDefault(); dispatch({ type: e.shiftKey ? 'redo' : 'undo' }); return; }
      if (e.key === 'Escape' && !typing && !document.querySelector('[role=dialog]')) {
        if (crop) setCrop(false); else if (s.selected) dispatch({ type: 'select', part: null }); else dispatch({ type: 'patch', patch: { canvasOpen: false } });
      }
      if (crop && !typing && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const d = e.shiftKey ? 6 : 2;
        const a = card.adjust;
        const map: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
        const [dx, dy] = map[e.key] ?? [0, 0];
        dispatch({ type: 'adjust', quiet: true, adjust: clampPos(a.zoom, a.x + dx, a.y + dy), note: 'Moved the photo.' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [crop, s.selected, card.adjust, locked, dispatch]);

  // Drag to reposition while cropping: one history entry per drag.
  const drag = useRef<{ x: number; y: number; ax: number; ay: number } | null>(null);
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const onPhotoPointerDown = (e: React.PointerEvent) => {
    if (!crop) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ax: card.adjust.x, ay: card.adjust.y };
  };
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current; if (!d) return;
      const box = refs.current.photo?.getBoundingClientRect(); if (!box) return;
      const nx = d.ax + ((e.clientX - d.x) / box.width) * 100 / card.adjust.zoom;
      const ny = d.ay + ((e.clientY - d.y) / box.height) * 100 / card.adjust.zoom;
      setLive(clampPos(card.adjust.zoom, nx, ny));
    };
    const up = () => {
      if (drag.current && live) dispatch({ type: 'adjust', quiet: true, adjust: live, note: 'Repositioned the photo.' });
      drag.current = null; setLive(null);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [live, card.adjust.zoom, dispatch]);

  // Manual resize: corner handles on the selected greeting, signature or photo. Text scales; the photo zooms in its frame.
  const [liveScale, setLiveScale] = useState<number | null>(null);
  const resizedAt = useRef(0);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = sel && sel !== 'frame' ? refs.current[sel] : null; const st = stage.current;
      if (!el || !st) { setBox(null); return; }
      const a = el.getBoundingClientRect(), b = st.getBoundingClientRect();
      setBox({ x: a.left - b.left + st.scrollLeft, y: a.top - b.top + st.scrollTop, w: a.width, h: a.height });
    };
    const r = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(r); window.removeEventListener('resize', measure); };
  }, [sel, card, width, liveScale, live]);
  const scaleOf = (p: Part) => p === 'photo' ? card.adjust.zoom : (card.scale?.[p as 'greeting' | 'signature'] ?? 1);
  const onHandleDown = (e: React.PointerEvent, cx: number, cy: number) => {
    if (!sel || sel === 'frame') return;
    e.preventDefault(); e.stopPropagation();
    const p = sel, start = scaleOf(p), d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
    const [lo, hi] = p === 'photo' ? [1, 1.8] : [SCALE_MIN, SCALE_MAX];
    let v = start;
    const move = (ev: PointerEvent) => { v = Math.max(lo, Math.min(hi, +(start * (Math.hypot(ev.clientX - cx, ev.clientY - cy) / d0)).toFixed(2))); setLiveScale(v); };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      setLiveScale(null); resizedAt.current = performance.now();
      if (v === start) return;
      if (p === 'photo') dispatch({ type: 'adjust', quiet: true, adjust: { zoom: v, ...clampPos(v, card.adjust.x, card.adjust.y) }, note: 'Resized the photo in its frame.' });
      else dispatch({ type: 'edit', quiet: true, change: (c: Card) => ({ scale: { ...c.scale, [p]: v } }), note: `Resized the ${p}.` });
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  const base = live ? { ...card, adjust: { ...card.adjust, ...live } } : card;
  const shown = liveScale == null || !sel ? base : sel === 'photo' ? { ...base, adjust: { ...base.adjust, zoom: liveScale } } : { ...base, scale: { ...base.scale, [sel]: liveScale } };
  const select = (p: Part) => !locked && dispatch({ type: 'select', part: s.selected === p ? null : p });

  return (
    <section className="ws" aria-label="Card canvas">
      <header className="ws-head">
        <IconButton label="Undo (⌘Z)" disabled={locked || !s.past.length} onClick={() => dispatch({ type: 'undo' })}><Undo2 /></IconButton>
        <IconButton label="Redo (⇧⌘Z)" disabled={locked || !s.future.length} onClick={() => dispatch({ type: 'redo' })}><Redo2 /></IconButton>
        <span className="ws-status" role="status">
          {locked ? <><Check aria-hidden="true" /> {compact ? 'Sent' : 'Sent, and saved to your Library'}</> : s.copy ? (compact ? 'A copy' : 'A copy. The card you sent stays as it was.') : sel ? (compact ? `${LABEL[sel]} selected` : `${LABEL[sel]} selected · Esc to deselect`) : compact ? 'Click a part to edit it' : 'Click any part of the card to edit it'}
        </span>
        <div className="ws-actions">
          <Button icon={<Download />} onClick={() => { downloadCard(card); toast('Saved holiday-card.png to Downloads'); }}>Download</Button>
          {locked ? (
            <Button onClick={() => dispatch({ type: 'patch', patch: { copy: true } })}>Edit a copy</Button>
          ) : !s.copy && <Button icon={<Send />} onClick={() => ace.share()}>Share</Button>}
          <IconButton label="Close canvas" onClick={() => dispatch({ type: 'patch', patch: { canvasOpen: false, selected: null } })}><X /></IconButton>
        </div>
      </header>

      <div className={`ws-stage${crop ? ' is-cropping' : ''}`} ref={stage} onClick={() => !locked && s.selected && performance.now() - resizedAt.current > 300 && dispatch({ type: 'select', part: null })}>
        <div onClick={(e) => e.stopPropagation()}>
          <CardView card={shown} width={width} interactive={!locked} selected={sel} onSelect={select} original={compare}
            partRef={(p) => (el: HTMLDivElement | null) => { refs.current[p] = el; }} onPhotoPointerDown={onPhotoPointerDown} />
        </div>
        {box && sel && sel !== 'frame' && !crop && (
          <div className="rs-box" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} aria-hidden="true">
            {(['nw', 'ne', 'sw', 'se'] as const).map((k) => (
              <span key={k} className={`rs-h rs-${k}`} title="Drag to resize" onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => { const st = stage.current!.getBoundingClientRect(); onHandleDown(e, st.left + box.x + box.w / 2 - stage.current!.scrollLeft, st.top + box.y + box.h / 2 - stage.current!.scrollTop); }} />
            ))}
            {liveScale != null && <span className="rs-val">{Math.round(liveScale * 100)}%</span>}
          </div>
        )}
        {/* Docked above the card on one row, so it never covers the card. */}
        <Compact.Provider value={compact}>
        <div className="ctb-dock" onClick={(e) => e.stopPropagation()}>
          {sel ? (
            <div className="ctb" role="toolbar" aria-label={`${LABEL[sel]} tools`}>
              <span className="ctb-title">{LABEL[sel]}</span>
              {sel === 'greeting' && <GreetingTools />}
              {sel === 'signature' && <SignatureTools />}
              {sel === 'photo' && <PhotoTools crop={crop} setCrop={setCrop} setCompare={setCompare} />}
              {sel === 'frame' && <FrameTools />}
            </div>
          ) : !locked && <p className="ctb-empty">Click the photo or the words to edit them, or describe any change in the chat</p>}
        </div>
        </Compact.Provider>
        {crop && <p className="ws-hint">Drag the photo or use the arrow keys to reposition it.</p>}
      </div>

      {!locked && (
        <div className="ws-layers" role="group" aria-label="Card parts">
          {PARTS.map((p) => <Pill key={p} selected={sel === p} onClick={() => select(p)}>{LABEL[p]}</Pill>)}
        </div>
      )}
    </section>
  );
}

function clampPos(zoom: number, x: number, y: number) {
  const lim = ((zoom - 1) / zoom) * 50;
  return { x: Math.max(-lim, Math.min(lim, x)), y: Math.max(-lim, Math.min(lim, y)) };
}

function GreetingTools() {
  const [s, dispatch] = useSession();
  const c = s.card!;
  const [text, setText] = useState(c.greeting);
  useEffect(() => setText(c.greeting), [c.greeting]);
  const commit = () => { const t = text.trim(); if (t && t !== c.greeting) dispatch({ type: 'edit', quiet: true, change: { greeting: t }, note: `Changed the greeting to “${t}”.` }); };
  const fonts = fontsFor(c);
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); commit(); }} className="ctb-field">
        <label className="sr-only" htmlFor="greet-text">Greeting text</label>
        <input id="greet-text" value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} />
      </form>
      <AssistMenu label="Suggest a greeting" options={greetingIdeas(c.greeting)} onPick={(t) => { setText(t); dispatch({ type: 'edit', quiet: true, change: { greeting: t }, note: `Changed the greeting to “${t}”.` }); }} />
      {/* Only fonts that suit this direction, each shown in its own type. */}
      <span className="ctb-group" role="radiogroup" aria-label="Font">
        {fonts.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={c.font === f} className={`ctb-opt${c.font === f ? ' is-on' : ''}`} style={{ fontFamily: FONTS[f].family, fontWeight: FONTS[f].weight, fontStyle: FONTS[f].style }}
            onClick={() => c.font !== f && dispatch({ type: 'edit', quiet: true, change: { font: f }, note: `Changed the greeting font to ${FONTS[f].name}.` })}>{FONTS[f].name}</button>
        ))}
      </span>
      <SizeSlider part="greeting" />
    </>
  );
}

function SignatureTools() {
  const [s, dispatch] = useSession();
  const c = s.card!;
  const [text, setText] = useState(c.signature);
  useEffect(() => setText(c.signature), [c.signature]);
  const commit = () => { const t = text.trim(); if (t !== c.signature) dispatch({ type: 'edit', quiet: true, change: { signature: t }, note: t ? `Signed it “${t}”.` : 'Removed the signature.' }); };
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); commit(); }} className="ctb-field is-wide">
        <label className="sr-only" htmlFor="sig-text">Signature</label>
        <input id="sig-text" value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} placeholder="Type how you sign your cards" autoFocus={!c.signature} />
      </form>
      <AssistMenu label="Suggest a signature" options={signatureIdeas(c.signature, USER.first)} onPick={(t) => { setText(t); dispatch({ type: 'edit', quiet: true, change: { signature: t }, note: `Signed it “${t}”.` }); }} />
      {c.signature && <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => dispatch({ type: 'edit', quiet: true, change: { signature: '' }, note: 'Removed the signature.' })}>Remove</Button>}
      {c.signature && <SizeSlider part="signature" />}
      <span className="ctb-note">Optional</span>
    </>
  );
}

/** Design: switch the whole creative direction, shown on her own card. Photo and words stay. */
function PhotoTools({ crop, setCrop, setCompare }: { crop: boolean; setCrop: (b: boolean) => void; setCompare: (b: boolean) => void }) {
  const compact = useContext(Compact);
  const [s, dispatch] = useSession();
  const c = s.card!;
  const a = c.adjust;
  const pool = [...new Set([...(c.photos.filter((p): p is number => p != null)), ...availablePhotos(s)])];
  const first = c.photos.find((p) => p != null) ?? null;
  const applied = first != null && !!c.effects?.[first];

  if (crop) {
    return (
      <>
        <IconButton label="Zoom out" disabled={a.zoom <= 1} onClick={() => { const z = Math.max(1, +(a.zoom - 0.15).toFixed(2)); dispatch({ type: 'adjust', quiet: true, adjust: { zoom: z, ...clampPos(z, a.x, a.y) }, note: 'Zoomed the photo out.' }); }}><Minus /></IconButton>
        <span className="ctb-val" aria-live="polite">{Math.round(a.zoom * 100)}%</span>
        <IconButton label="Zoom in" disabled={a.zoom >= 1.8} onClick={() => dispatch({ type: 'adjust', quiet: true, adjust: { zoom: Math.min(1.8, +(a.zoom + 0.15).toFixed(2)) }, note: 'Cropped in closer.' })}><Plus /></IconButton>
        <span className="ctb-sep" />
        {([['ArrowLeft', ArrowLeft, 'Move left'], ['ArrowUp', ArrowUp, 'Move up'], ['ArrowDown', ArrowDown, 'Move down'], ['ArrowRight', ArrowRight, 'Move right']] as const).map(([k, Icon, label]) => (
          <IconButton key={k} label={label} disabled={a.zoom <= 1} onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }))}><Icon /></IconButton>
        ))}
        <span className="ctb-sep" />
        <Button size="sm" variant="primary" onClick={() => setCrop(false)}>Done</Button>
      </>
    );
  }
  return (
    <>
      <Popover label="Replace photo" width={300} trigger={<><Images /> Replace</>}>
        {(close) => pool.length > 1 ? (
          <div className="swap-grid">
            {pool.map((id) => (
              <button key={id} type="button" className={first === id ? 'is-on' : ''} aria-label={photoById(id).alt} aria-pressed={first === id}
                onClick={() => { close(); if (first !== id) { const i = c.photos.findIndex((p) => p != null); const photos = [...c.photos]; photos[Math.max(0, i)] = id; dispatch({ type: 'edit', quiet: true, change: { photos, adjust: { ...a, zoom: 1, x: 0, y: 0 } }, note: `Swapped in ${photoById(id).alt.toLowerCase()}.` }); } }}>
                <img src={photoById(id).src} alt="" />
              </button>
            ))}
          </div>
        ) : (
          <div className="swap-empty"><p>Bring in your photos to choose a different one.</p><Button size="sm" icon={<FolderOpen />} onClick={() => { close(); dispatch({ type: 'openPicker', mode: 'folder', for: 'slot' }); }}>Choose a folder</Button></div>
        )}
      </Popover>
      {/* Cropping only where the layout shows one photo in a frame it can move within. */}
      {!['collage', 'polaroid'].includes(c.layout ?? 'framed') && <button type="button" className="pop-trigger" onClick={() => { if (a.zoom <= 1) dispatch({ type: 'adjust', quiet: true, adjust: { zoom: 1.15 }, note: 'Cropped in a little.' }); setCrop(true); }}><Crop /> {compact ? 'Crop' : 'Crop and move'}</button>}
      {applied && <button type="button" className="pop-trigger" onClick={() => { const fx = { ...c.effects }; delete fx[first!]; dispatch({ type: 'edit', quiet: true, change: { effects: fx }, note: 'Back to your original photo.' }); }}><Undo2 /> Original photo</button>}
      {applied && (
        <button type="button" className="pop-trigger" onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)}
          onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setCompare(true); }} onKeyUp={() => setCompare(false)} aria-label="Hold to compare with the original" title="Hold to compare with the original"><Eye /> Compare</button>
      )}
    </>
  );
}

/** The keyboard-friendly twin of the resize handles. Commits once, when she lets go. */
function SizeSlider({ part }: { part: 'greeting' | 'signature' }) {
  const [s, dispatch] = useSession();
  const cur = s.card!.scale?.[part] ?? 1;
  const [v, setV] = useState(cur);
  useEffect(() => setV(cur), [cur]);
  const commit = () => { if (v !== cur) dispatch({ type: 'edit', quiet: true, change: (c: Card) => ({ scale: { ...c.scale, [part]: v } }), note: `Resized the ${part}.` }); };
  return (
    <label className="ctb-size">
      <span>Size</span>
      <input type="range" min={SCALE_MIN * 100} max={SCALE_MAX * 100} step={5} value={Math.round(v * 100)} aria-valuetext={`${Math.round(v * 100)}%`}
        onChange={(e) => setV(+e.target.value / 100)} onPointerUp={commit} onKeyUp={commit} onBlur={commit} />
      <span className="ctb-val">{Math.round(v * 100)}%</span>
    </label>
  );
}

/** Her own background or frame, from her computer. Nothing is uploaded anywhere. */
function FrameTools() {
  const [s, dispatch] = useSession();
  const c = s.card!;
  const pick = (key: 'bgImage' | 'frameImage') => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp,image/svg+xml';
    inp.onchange = () => {
      const f = inp.files?.[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => dispatch({ type: 'edit', quiet: true, change: { [key]: String(r.result) } as Partial<Card>, note: key === 'bgImage' ? `Used ${f.name} as the background.` : `Added ${f.name} as a frame.` });
      r.readAsDataURL(f);
    };
    inp.click();
  };
  return (
    <>
      <Button size="sm" icon={<ImageUp />} onClick={() => pick('bgImage')}>{c.bgImage ? 'Replace background' : 'Import background'}</Button>
      {c.bgImage && <IconButton label="Remove background" onClick={() => dispatch({ type: 'edit', quiet: true, change: { bgImage: undefined }, note: 'Removed your background.' })}><Trash2 /></IconButton>}
      <span className="ctb-sep" />
      <Button size="sm" icon={<Frame />} onClick={() => pick('frameImage')}>{c.frameImage ? 'Replace frame' : 'Import frame'}</Button>
      {c.frameImage && <IconButton label="Remove frame" onClick={() => dispatch({ type: 'edit', quiet: true, change: { frameImage: undefined }, note: 'Removed your frame.' })}><Trash2 /></IconButton>}
      <span className="ctb-note">PNG frames with a clear middle work best</span>
    </>
  );
}
