/*
  Holiday photo effects (proposed; generation is SIMULATED with prepared images).
  The photo layer: changes the source photo's setting, never the card design.
  Visual previews, always a "Keep original" option, compare before and after,
  then accept, try another version, or revert. Used in the chat (when the photo
  doesn't already feel festive) and from the photo tools on the canvas.
*/
import { useEffect, useRef, useState } from 'react';
import { Check, Eye, Loader2, RotateCcw, Wand2 } from 'lucide-react';
import { Button } from '../ui/primitives';
import { photoById } from '../data/photos';
import { EFFECTS, effectById, effectForWords, effectKey, effectUrl, effectsFor, parseKey, variants, type EffectId } from '../data/effects';
import { useSession } from '../state/session';
import { ms } from '../demo/pace';
import { availablePhotos } from './create';
import './effects.css';

type Phase = { at: 'choose' } | { at: 'custom' } | { at: 'generating'; effect: EffectId; variant: number } | { at: 'preview'; effect: EffectId; variant: number };

export function HolidayEffects({ photo, where, onDone, start }: { photo: number; where: 'chat' | 'canvas'; onDone?: (accepted: boolean) => void; start?: EffectId | null }) {
  const [s, dispatch] = useSession();
  const card = s.card!;
  const applied = card.effects?.[photo] ? parseKey(card.effects[photo]) : null;
  const [phase, setPhase] = useState<Phase>({ at: 'choose' });
  const [words, setWords] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [peek, setPeek] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Asked for a specific effect in the chat: start creating it straight away.
  useEffect(() => { if (start && variants(photo, start).length) generate(start); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const original = photoById(photo);
  const available = effectsFor(photo);

  const generate = (effect: EffectId, variant = 1) => {
    setPhase({ at: 'generating', effect, variant });
    timer.current = window.setTimeout(() => setPhase({ at: 'preview', effect, variant }), ms(1800));
  };
  const setEffect = (key: string | null, note: string) => {
    const next = { ...(card.effects ?? {}) };
    if (key) next[photo] = key; else delete next[photo];
    dispatch({ type: 'edit', change: { effects: next }, note, quiet: where === 'canvas' });
  };
  const keepOriginal = () => {
    if (applied) setEffect(null, 'Switched back to your original photo. Everything else kept.');
    onDone?.(false);
  };

  if (phase.at === 'generating') {
    const e = effectById(phase.effect);
    return (
      <div className="fx">
        <div className="fx-gen" role="status" aria-busy="true">
          <img src={original.src} alt="" />
          <span><Loader2 className="spin" aria-hidden="true" /> Creating {e.name.toLowerCase()}…</span>
        </div>
      </div>
    );
  }

  if (phase.at === 'preview') {
    const e = effectById(phase.effect);
    const key = effectKey(photo, phase.effect, phase.variant);
    const all = variants(photo, phase.effect);
    const nextV = all[(all.indexOf(phase.variant) + 1) % all.length];
    return (
      <div className="fx">
        <div className="fx-compare">
          <figure><img src={original.src} alt={`Original: ${original.alt}`} /><figcaption>Original</figcaption></figure>
          <figure className="is-after">
            <img src={peek ? original.src : effectUrl(key)} alt={`${e.name}: ${original.alt}, in a new setting`} />
            <figcaption>{peek ? 'Original' : e.name}</figcaption>
          </figure>
        </div>
        <p className="fx-fine">Everyone should still look like themselves. If anyone doesn’t, keep your original.</p>
        <div className="row-actions">
          <Button variant="primary" icon={<Check />} onClick={() => { setEffect(key, `Gave your photo the ${e.name.toLowerCase()} effect. Your original is kept, and you can switch back any time.`); onDone?.(true); }}>Use this</Button>
          {all.length > 1 && <Button onClick={() => generate(phase.effect, nextV)}>Try another version</Button>}
          <Button variant="ghost" icon={<Eye />} onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}
            onKeyDown={(ev) => { if (ev.key === ' ' || ev.key === 'Enter') setPeek(true); }} onKeyUp={() => setPeek(false)}>Hold to compare</Button>
          <Button variant="ghost" onClick={() => setPhase({ at: 'choose' })}>Other effects</Button>
          <Button variant="ghost" onClick={keepOriginal}>Keep original</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fx">
      <div className="fx-grid" role="list" aria-label="Holiday effects for this photo">
        <button type="button" role="listitem" className={`fx-tile${!applied ? ' is-on' : ''}`} onClick={keepOriginal}>
          <img src={original.src} alt="" />
          <b>{applied ? 'Back to original' : 'Keep original'}</b>
          <small>Your photo, exactly as it is</small>
        </button>
        {EFFECTS.map((e) => {
          const has = available.some((a) => a.id === e.id);
          if (!has) return null;
          const on = applied?.effect === e.id;
          return (
            <button key={e.id} type="button" role="listitem" className={`fx-tile${on ? ' is-on' : ''}`} onClick={() => generate(e.id, on ? applied!.variant : 1)}>
              <img src={effectUrl(effectKey(photo, e.id, 1))} alt="" />
              <b>{e.name}</b>
              <small>{e.detail}</small>
            </button>
          );
        })}
        <button type="button" role="listitem" className="fx-tile is-custom" onClick={() => setPhase({ at: 'custom' })}>
          <span className="fx-custom-ico"><Wand2 aria-hidden="true" /></span>
          <b>Custom look</b>
          <small>Describe the setting you’d like</small>
        </button>
      </div>
      {phase.at === 'custom' && (
        <form className="inline-form fx-form" onSubmit={(ev) => {
          ev.preventDefault();
          const e = effectForWords(words);
          if (e && available.some((a) => a.id === e)) { setHint(null); generate(e); }
          else setHint(`I can do ${available.map((a) => a.name.toLowerCase()).join(', ')} for this photo. Try one of those, or pick a tile above.`);
        }}>
          <label className="sr-only" htmlFor={`fx-words-${where}`}>Describe the look</label>
          <input id={`fx-words-${where}`} value={words} onChange={(ev) => setWords(ev.target.value)} placeholder="For example: by a fireplace with a tree behind us" autoFocus />
          <Button variant="primary" type="submit" disabled={!words.trim()}>Create</Button>
        </form>
      )}
      {hint && <p className="fx-fine" role="status">{hint}</p>}
      {applied && <p className="fx-fine"><RotateCcw aria-hidden="true" /> Using {effectById(applied.effect).name.toLowerCase()}. Your original is kept.</p>}
    </div>
  );
}

/** In the chat, when she asks for a holiday feel. */
export function EffectsMessage({ photo, effect, latest }: { photo: number; effect: EffectId | null; latest: boolean }) {
  const [s] = useSession();
  const [closed, setClosed] = useState<null | boolean>(null);
  const has = effectsFor(photo).length > 0;
  const askedFor = effect ? effectById(effect) : null;
  if (!s.card) return null;
  if (!has) {
    const others = availablePhotos(s).filter((p) => p !== photo && effectsFor(p).length);
    return <div className="msg-ace"><p>{others.length ? `This photo works best as it is. For a new holiday scene, try ${others.map((p) => photoById(p).alt.toLowerCase()).join(' or ')}: ask me, or change the photo first.` : 'This photo works best as it is. Try another direction for the card instead.'}</p></div>;
  }
  if (closed !== null || !latest) {
    return <div className="msg-ace"><p className="muted">{closed ? 'Using the new version of your photo.' : closed === false ? 'Kept your original photo.' : 'Holiday effects for your photo.'}</p></div>;
  }
  return (
    <div className="msg-ace">
      <p>{askedFor ? `Here’s the ${askedFor.name.toLowerCase()} version of your photo. ${askedFor.level === 'art' ? 'It’s painted, so faces are stylized, but it’s still the four of you.' : 'The setting changes, and everyone still looks like themselves.'} Your original is kept.` : 'A few holiday takes on your photo: a new setting, or the four of you painted. Your original is kept.'}</p>
      <HolidayEffects photo={photo} where="chat" start={effect && variants(photo, effect).length ? effect : null} onDone={(ok) => setClosed(ok)} />
    </div>
  );
}
