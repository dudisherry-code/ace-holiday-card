/*
  The card, built from separate layers: photo(s), greeting, signature and frame.
  Changing one layer never touches the others.

  In the canvas it's interactive: hover outlines a part, click or Enter selects
  it. Parts are focusable in visual order: photo, greeting, signature, frame.
*/
import { useSyncExternalStore, type CSSProperties, type KeyboardEvent, type MouseEvent, type Ref } from 'react';
import { FONTS, LOOKS } from '../data/looks';
import { photoById } from '../data/photos';
import { photoSrc } from '../data/effects';
import type { Card, Part, Version } from '../state/session';
import { fxSvg, moodFilter, sceneSvg } from './art';
import { frameArt } from './art3';
import { FRAMES, focusFor, frac, frameText } from './frames';

/** Re-measure text once web fonts finish loading. */
let fontTick = 0;
const subFonts = (cb: () => void) => { const f = () => { fontTick++; cb(); }; document.fonts.addEventListener('loadingdone', f); return () => document.fonts.removeEventListener('loadingdone', f); };
const useFontTick = () => useSyncExternalStore(subFonts, () => fontTick);
import './card.css';

type Props = {
  card: Card;
  width: number | string;
  version?: Version;
  interactive?: boolean;
  selected?: Part | null;
  onSelect?: (p: Part) => void;
  original?: boolean;              // show photos without enhancements (Compare)
  partRef?: (p: Part) => Ref<HTMLDivElement>;
  label?: string;
  onPhotoPointerDown?: (e: React.PointerEvent) => void;
  /** "Bring it to life": the photo moves inside its own frame shape; an AI clip plays there when one exists. */
  alive?: { clip?: string; playing: boolean };
};

export function photoStyle(card: Card, original = false): CSSProperties {
  const a = card.adjust;
  if (original) return {};
  return {
    transform: `scale(${a.zoom}) translate(${a.x}%, ${a.y}%)`,
    filter: `brightness(${a.light}) saturate(${1 + a.warmth * 0.12}) sepia(${a.warmth * 0.22})${moodFilter(a.mood)}`,
  };
}

export function CardView({ card, width, version, interactive, selected, onSelect, original, partRef, label, onPhotoPointerDown, alive }: Props) {
  const look = LOOKS[card.look];
  const font = FONTS[card.font];
  const greeting = version?.greeting ?? card.greeting;
  const photos = version?.photo != null ? [version.photo, ...card.photos.slice(1)] : card.photos;
  const frame = card.frame ?? look.bg;
  const scene = look.scene && (card.layout ?? 'framed') !== 'full' ? sceneSvg(look.scene, frame, look.accent) : null;
  const fx = original ? null : fxSvg(card.adjust.mood, card.adjust.overlay);
  const front = look.front ? sceneSvg(look.front, frame, look.accent) : null;
  const pad = look.pad && (card.layout ?? 'framed') === 'framed' ? { padding: `${look.pad[0]}cqw ${look.pad[1]}cqw ${look.pad[2]}cqw` } : undefined;

  const part = (p: Part, extra = '') => interactive ? {
    role: 'button', tabIndex: 0, 'aria-label': `${p[0].toUpperCase()}${p.slice(1)}${selected === p ? ', selected' : ''}`,
    'aria-pressed': selected === p,
    className: `card-part ${extra}${selected === p ? ' is-selected' : ''}`,
    onClick: (e: MouseEvent) => { e.stopPropagation(); onSelect?.(p); },
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onSelect?.(p); } },
    ref: partRef?.(p),
  } : { className: extra };

  const greetingEl = (
    <div {...part('greeting', `card-greeting size-${card.size}`)}
      style={{ zoom: card.scale?.greeting ?? 1, fontFamily: font.family, fontWeight: font.weight, fontStyle: font.style, textTransform: font.upper ? 'uppercase' : undefined, color: card.place === 'over' || card.layout === 'full' ? (card.ink ?? '#fff') : (card.ink ?? look.ink) }}>
      {version?.to ? `${greeting}, ${version.to}` : greeting}
    </div>
  );

  useFontTick();
  if (look.frame) {
    // A painted frame card: frame art, her photo in the window, then dedication, greeting and signature beside it.
    const f = FRAMES[look.frame];
    const win = frac(f, f.window);
    const id = photos.find((p): p is number => p != null);
    const fp = id != null ? focusFor(id, f) : { x: 50, y: 50 };
    const t = frameText(card, f, greeting, version?.to);
    const ink = card.ink ?? f.ink;
    const maskPos = `${(win.l / (1 - win.w)) * 100}% ${(win.t / (1 - win.h)) * 100}%`;
    const mask = { maskImage: `url(${f.mask})`, WebkitMaskImage: `url(${f.mask})`, maskSize: `${100 / win.w}% ${100 / win.h}%`, WebkitMaskSize: `${100 / win.w}% ${100 / win.h}%`, maskPosition: maskPos, WebkitMaskPosition: maskPos, maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat' } as CSSProperties;
    return (
      <div
        className={`card is-frame look-${card.look} frame-${f.id}${interactive ? ' is-interactive' : ''}${selected === 'frame' ? ' frame-selected' : ''}`}
        style={{ width, '--ink': ink } as CSSProperties}
        role={interactive ? undefined : 'img'}
        aria-label={interactive ? undefined : label ?? `Holiday card: ${version?.to ? `for ${version.to}, ` : ''}${greeting}${card.signature ? `, signed ${card.signature}` : ''}`}
        onClick={interactive ? () => onSelect?.('frame') : undefined}
        ref={interactive ? partRef?.('frame') : undefined}
      >
        <img className="frame-art" src={f.src} alt="" aria-hidden="true" draggable={false} />
        <div {...part('photo', 'frame-window')} style={{ left: `${win.l * 100}%`, top: `${win.t * 100}%`, width: `${win.w * 100}%`, height: `${win.h * 100}%` }} onPointerDown={onPhotoPointerDown}>
          <div className="frame-mask" style={mask}>
          {id != null && (
            <div className={`card-photo${alive ? ` is-alive${alive.playing ? '' : ' is-paused'}` : ''}`}>
              {alive?.clip
                ? <video src={alive.clip} muted loop playsInline autoPlay style={{ ...photoStyle(card, original), objectPosition: `${fp.x}% ${fp.y}%` }} />
                : <img src={original ? photoById(id).src : photoSrc(card.effects, id)} alt={interactive ? photoById(id).alt : ''} style={{ ...photoStyle(card, original), objectPosition: `${fp.x}% ${fp.y}%` }} draggable={false} />}
              {card.adjust.glow && !original && <div className="card-glow" aria-hidden="true" />}
              {fx && <div className="card-fx" aria-hidden="true" dangerouslySetInnerHTML={{ __html: fx }} />}
            </div>
          )}
          </div>
        </div>
        <div className="frame-text" style={{ left: `${t.box.l * 100}%`, top: `${t.box.t * 100}%`, width: `${t.box.w * 100}%`, height: `${t.box.h * 100}%` }}>
          {t.dedication && <div className="frame-dedication" style={{ fontSize: `${t.dedication.size}cqw`, color: f.soft }}>{t.dedication.lines[0]}</div>}
          <div {...part('greeting', 'card-greeting frame-greeting')} style={{ fontSize: `${t.greeting.size}cqw`, fontFamily: font.family, fontWeight: font.weight, fontStyle: font.style, color: ink }}>
            {t.greeting.lines.map((l, i, a) => <span key={i}>{l}{i < a.length - 1 ? ' ' : ''}</span>)}
          </div>
          <span className="frame-rule" aria-hidden="true" style={{ background: f.rule }} />
          {(card.signature || interactive) && (
            <div {...part('signature', `card-signature frame-signature${card.signature ? '' : ' is-empty'}`)} style={{ fontSize: `${t.signature?.size ?? 2.4}cqw`, color: f.soft }}>
              {t.signature ? t.signature.lines.map((l, i, a) => <span key={i}>{l}{i < a.length - 1 ? ' ' : ''}</span>) : (interactive ? 'Add a signature' : '')}
            </div>
          )}
        </div>
      </div>
    );
  }
  const shown = version?.to ? `${greeting}, ${version.to}` : greeting;
  return (
    <div
      className={`card look-${card.look} layout-${card.layout ?? 'framed'}${look.foil && !card.ink ? ' is-foil' : ''} photos-${photos.length}${interactive ? ' is-interactive' : ''}${selected === 'frame' ? ' frame-selected' : ''}`}
      style={{ width, '--frame': card.frame ?? look.bg, '--ink': card.ink ?? look.ink, '--accent': look.accent } as CSSProperties}
      role={interactive ? undefined : 'img'}
      aria-label={interactive ? undefined : label ?? `Holiday card: ${shown}${card.signature ? `, signed ${card.signature}` : ''}${card.note?.trim() ? `. Note: ${card.note.trim()}` : ''}`}
      onClick={interactive ? () => onSelect?.('frame') : undefined}
      ref={interactive ? partRef?.('frame') : undefined}
    >
      {card.bgImage ? <img className="card-bg-img" src={card.bgImage} alt="" aria-hidden="true" /> : scene && <div className="card-scene" aria-hidden="true" dangerouslySetInnerHTML={{ __html: scene }} />}
      <div className="card-in" style={pad}>
      <div {...part('photo', 'card-photos')} onPointerDown={onPhotoPointerDown}>
        {photos.map((id, i) => id == null ? (
          <div key={i} className="card-empty"><span>Empty photo space</span></div>
        ) : (
          <div key={i} className={`card-photo${alive && i === 0 ? ` is-alive${alive.playing ? '' : ' is-paused'}` : ''}`}>
            {alive?.clip && i === 0
              ? <video src={alive.clip} muted loop playsInline autoPlay style={photoStyle(card, original)} />
              : <img src={original ? photoById(id).src : photoSrc(card.effects, id)} alt={interactive ? photoById(id).alt : ''} style={photoStyle(card, original)} draggable={false} />}
            {card.adjust.glow && !original && <div className="card-glow" aria-hidden="true" />}
            {fx && <div className="card-fx" aria-hidden="true" dangerouslySetInnerHTML={{ __html: fx }} />}
          </div>
        ))}
        {card.place === 'over' && <div className="card-over">{greetingEl}</div>}
      </div>
      <div className="card-text">
        {look.kicker && card.place === 'below' && <div className="card-kicker" aria-hidden={interactive ? undefined : true}>{look.kicker}</div>}
        {card.place === 'below' && greetingEl}
        {(card.signature || interactive) && (
          <div {...part('signature', `card-signature${card.signature ? '' : ' is-empty'}`)} style={{ zoom: card.scale?.signature ?? 1, color: card.layout === 'full' ? (card.ink ?? '#fff') : (card.ink ?? look.ink) }}>
            {card.signature || (interactive ? 'Add a signature' : '')}
          </div>
        )}
      </div>
      </div>
      {frameArt(card.look) ? <><img className="card-front card-front-img" src={frameArt(card.look)} alt="" aria-hidden="true" />{card.look === 'wreath' && <div className="card-front" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sceneSvg('wreathBanner', frame, look.accent) }} />}</> : front && <div className="card-front" aria-hidden="true" dangerouslySetInnerHTML={{ __html: front }} />}
      {card.frameImage && <img className="card-frame-img" src={card.frameImage} alt="" aria-hidden="true" />}
      {card.note?.trim() && <div className="card-note" style={{ color: card.ink ?? look.ink }}>{card.note.trim()}</div>}
    </div>
  );
}
