/*
  Ace's homepage composer, extended with guidance (DESIGN-SYSTEM.md, "Guided composer").

  - Inline ghost text and dashed pills suggest the next phrase. Tab accepts the
    ghost text, a click accepts any pill, Esc hides them. They never send.
  - The hint row notices what her words imply (photos not attached, a card she
    started elsewhere) and offers one or two actions. It never opens anything
    by itself and never blocks sending.
  - Chat is selected in the mode switcher, as in Ace. Generate is a mode beside it (Sherry, Dec 31).
  - Enter sends, Shift+Enter adds a line, and IME composition is respected.
*/
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ms } from '../demo/pace';
import { ArrowRight, FolderOpen, Globe, ImagePlus, Images, MessageCircle, Paperclip, Plus, Sparkles, X } from 'lucide-react';
import { Button, IconButton, Kbd, Pill } from '../ui/primitives';
import { useSession } from '../state/session';
import { AttachmentTile } from './AttachmentTile';
import { useSeasonal } from '../chat/bonus';
import { intentFor, suggestionsFor, type Intent } from './guidance';
import './composer.css';

const HINT_DELAY = 600; // ms after she stops typing

type Mode = 'chat' | 'search' | 'generate';

export function Composer() {
  const [s, dispatch] = useSession();
  const text = s.draft;
  const ta = useRef<HTMLTextAreaElement>(null);
  const [caretAtEnd, setCaretAtEnd] = useState(true);
  const [hideSuggestions, setHideSuggestions] = useState(false);
  const [intent, setIntent] = useState<Intent>(null);
  const [dismissed, setDismissed] = useState<Intent[]>([]);
  const [mode, setMode] = useState<Mode>('chat');
  const [menuOpen, setMenuOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const seasonal = useSeasonal();
  const hintId = useId();

  // Once the card is done, the start is the most timely next task, not another card; the list holds the rest.
  const start = seasonal.done ? seasonal.items[0]?.title ?? '' : undefined;
  const list = seasonal.done ? seasonal.items.slice(1) : seasonal.items;
  const suggestions = useMemo(() => (hideSuggestions || !caretAtEnd ? [] : suggestionsFor(text, start)), [text, hideSuggestions, caretAtEnd, start]);
  const mirror = useRef<HTMLDivElement>(null);
  const ghost = suggestions[0] ?? '';

  // Intent is read after a short pause, so the hint doesn't flicker while she types.
  useEffect(() => {
    const t = window.setTimeout(() => setIntent(intentFor(text, !!s.attachment)), ms(HINT_DELAY));
    return () => window.clearTimeout(t);
  }, [text, s.attachment]);
  // Attaching photos answers the hint at once.
  useEffect(() => { if (s.attachment) setIntent((i) => (i === 'draft' ? i : null)); }, [s.attachment]);
  // A new message starts with no dismissed hints.
  useEffect(() => { if (text === '') setDismissed([]); }, [text]);

  // Grow with the text, as Ace's composer does, up to a limit.
  useLayoutEffect(() => {
    const el = ta.current; if (!el) return;
    el.style.height = '0px';
    // The ghost text can wrap to a new line: make room for it, so it never overlaps what's below.
    el.style.height = `${Math.min(Math.max(el.scrollHeight, mirror.current?.scrollHeight ?? 0), 168)}px`;
  }, [text, ghost]);

  useEffect(() => { ta.current?.focus(); }, []);

  const setText = (t: string) => { dispatch({ type: 'draft', text: t }); setHideSuggestions(false); };
  const accept = (phrase: string, immediateIntent = true) => {
    const next = text + phrase;
    setText(next);
    if (immediateIntent) setIntent(intentFor(next, !!s.attachment));
    requestAnimationFrame(() => { const el = ta.current; if (!el) return; el.focus(); el.setSelectionRange(next.length, next.length); setCaretAtEnd(true); });
  };
  const canSend = text.trim().length > 0 || !!s.attachment;
  const send = () => { if (canSend) dispatch({ type: 'send' }); };

  const typing = useRef(false);
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab' && e.key !== 'Shift') typing.current = true;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      send();
    } else if (e.key === 'Tab' && !e.shiftKey && ghost && typing.current) {
      e.preventDefault();
      accept(ghost);
    } else if (e.key === 'Escape') {
      if (suggestions.length) { e.preventDefault(); setHideSuggestions(true); }
      else if (menuOpen) setMenuOpen(false);
    }
  };
  const trackCaret = () => { const el = ta.current!; setCaretAtEnd(el.selectionStart === el.value.length); };

  const visibleIntent = intent && !dismissed.includes(intent) ? intent : null;
  const pick = (mode: 'files' | 'folder') => { setMenuOpen(false); dispatch({ type: 'openPicker', mode }); };

  return (
    <div className="composer" onKeyDown={(e) => { if (e.key === 'Escape' && menuOpen) setMenuOpen(false); }}>
      {s.attachment && (
        <div className="composer-attachments">
          <AttachmentTile attachment={s.attachment} onRemove={() => dispatch({ type: 'detach' })} />
        </div>
      )}

      <div className="composer-input">
        <div className="composer-mirror" aria-hidden="true" ref={mirror}>
          <span className="mirror-text">{text}</span>
          {ghost && <span className="ghost">{ghost}</span>}
        </div>
        <textarea
          ref={ta}
          rows={1}
          value={text}
          onPointerDown={() => { typing.current = true; }}
          onFocus={() => setFocused(true)}
          onBlur={() => { typing.current = false; window.setTimeout(() => setFocused(false), 150); }}
          aria-label="Message Ace"
          aria-describedby={visibleIntent ? hintId : undefined}
          placeholder={ghost ? '' : 'Ask anything'}
          onChange={(e) => { setText(e.target.value); trackCaret(); }}
          onKeyDown={onKeyDown}
          onKeyUp={trackCaret}
          onClick={trackCaret}
          spellCheck
        />
      </div>

      {suggestions.length > 0 && (
        <div className="suggestions" role="group" aria-label="Suggestions">
          <span className="suggestions-label"><Sparkles aria-hidden="true" /> Suggestions</span>
          {text.trim() === ''
            ? <Pill suggest onClick={() => accept(suggestions[0])}>Use this start</Pill>
            : suggestions.map((p) => (
              <Pill key={p} suggest onClick={() => accept(p)}>{p.replace(/^[,\s]+/, '')}</Pill>
            ))}
          <span className="suggestions-keys" aria-hidden="true"><Kbd>Tab</Kbd> to add</span>
        </div>
      )}

      <div id={hintId} role="status" aria-live="polite" className="hint-slot">
        {visibleIntent && (
          <div className="hint">
            {visibleIntent === 'draft' ? <Paperclip aria-hidden="true" /> : <Images aria-hidden="true" />}
            <span className="hint-text">
              {visibleIntent === 'needsPhotos' && 'Sounds like this card needs your photos.'}
              {visibleIntent === 'findPhotos' && 'Share a folder and I’ll suggest the photos that would work best.'}
              {visibleIntent === 'draft' && (s.openTabs.includes('foldline') ? 'I can see a card you started in your Canva tab. We can build on what you already have.' : 'Started it somewhere else? Open it in a tab, and I can build on what you already have.')}
            </span>
            {visibleIntent === 'needsPhotos' && <>
              <Button size="sm" onClick={() => pick('files')}>Add photos</Button>
              <Button size="sm" icon={<FolderOpen />} onClick={() => pick('folder')}>Choose a folder</Button>
            </>}
            {visibleIntent === 'findPhotos' && <>
              <Button size="sm" icon={<FolderOpen />} onClick={() => pick('folder')}>Choose a folder</Button>
              <Button size="sm" onClick={() => pick('files')}>Add photos</Button>
            </>}
            {visibleIntent === 'draft' && <>
              {s.openTabs.includes('foldline')
                ? <Button size="sm" onClick={() => dispatch({ type: 'patch', patch: { tabPermission: 'composer' } })}>Bring it in</Button>
                : <Button size="sm" onClick={() => dispatch({ type: 'patch', patch: { tab: 'foldline', askAce: 'foldline' } })}>Open my card in a new tab</Button>}
            </>}
            <IconButton label="Dismiss" className="hint-dismiss" onClick={() => { setDismissed((d) => [...d, visibleIntent]); ta.current?.focus(); }}><X /></IconButton>
          </div>
        )}
      </div>

      <div className="composer-bar">
        <div className="add-wrap">
          <IconButton label="Add photos and files" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}><Plus /></IconButton>
          {menuOpen && (
            <div className="menu" role="menu" aria-label="Add">
              <p className="menu-label">Files</p>
              <button role="menuitem" type="button" autoFocus onClick={() => pick('files')}><Paperclip /> Upload files</button>
              <button role="menuitem" type="button" onClick={() => pick('folder')}><FolderOpen /> Choose a folder</button>
            </div>
          )}
        </div>
        <div className="modes" role="radiogroup" aria-label="Mode">
          {([['chat', 'Chat', MessageCircle], ['search', 'Search', Globe], ['generate', 'Generate', ImagePlus]] as const).map(([m, label, Icon]) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} aria-label={label} title={label}
              className={`mode${mode === m ? ' is-on' : ''}`} onClick={() => setMode(m)}>
              <Icon aria-hidden="true" />{mode === m && <span>{label}</span>}
            </button>
          ))}
        </div>
        <button type="button" className="send" aria-label="Send" disabled={!canSend} onClick={send}><ArrowRight /></button>
      </div>
      {/* On the homepage, before she types: seasonal tasks she hasn't started, as Ace lists typing suggestions. */}
      {s.aceView === 'home' && focused && !text.trim() && !s.attachment && list.length > 0 && (
        <ul className="composer-drop" role="listbox" aria-label="Suggestions">
          {list.map((it) => (
            <li key={it.id} role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => seasonal.go(it.id)}>
              <MessageCircle aria-hidden="true" /> {it.title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
