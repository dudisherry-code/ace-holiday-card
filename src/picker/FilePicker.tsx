/*
  Simulated macOS open panel, modeled on Ace screenshot 04. It opens only when
  she presses an action. The family_photos folder is in Downloads.

  - "folder" mode: choose a whole folder. Select it and press Open.
  - "files" mode: open the folder, then select photos. Click selects one,
    ⌘-click or Shift-click selects more, ⌘A selects all.
  Keyboard: ↑ ↓ move, Enter opens, Esc cancels. Focus stays in the panel and
  returns to where it was when the panel closes.
*/
import { FocusTrap } from '../ui/useModal';
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ChevronLeft, ChevronRight, ChevronsUpDown, Clock, Cloud, Download, FileText, Folder, HardDrive, Monitor, Search, Users } from 'lucide-react';
import { FOLDER_NAME, PHOTOS } from '../data/photos';
import { useSession } from '../state/session';
import './picker.css';

type Row = { key: string; name: string; size: string; kind: string; date: string; folder?: boolean; photoId?: number; dim?: boolean; private?: boolean };

const DOWNLOADS: Row[] = [
  { key: 'folder', name: FOLDER_NAME, size: '--', kind: 'Folder', date: 'Today at 9:24', folder: true },
  { key: 'zip', name: `${FOLDER_NAME}.zip`, size: '4.1 MB', kind: 'ZIP archive', date: 'Today at 9:24', dim: true },
  { key: 'p1', name: '', size: '50 KB', kind: 'PDF Document', date: '27 Dec 2026 at 13:57', dim: true, private: true },
  { key: 'dmg', name: 'AceSetup.dmg', size: '5.5 MB', kind: 'Disk Image', date: '23 Dec 2026 at 14:54', dim: true },
  { key: 'p2', name: '', size: '49 KB', kind: 'PDF Document', date: '20 Dec 2026 at 14:23', dim: true, private: true },
];
const IN_FOLDER: Row[] = PHOTOS.map((p) => ({ key: `ph${p.id}`, name: p.file, size: `${p.kb} KB`, kind: 'JPEG image', date: 'Today at 9:24', photoId: p.id }));

export function FilePicker() {
  const [s, dispatch] = useSession();
  const mode = s.picker!.mode;
  const forSlot = s.picker!.for === 'slot';
  const [inFolder, setInFolder] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<Element | null>(document.activeElement);

  const rows = inFolder ? IN_FOLDER : DOWNLOADS;
  const selectable = (r: Row) => !r.dim && (mode === 'folder' ? !!r.folder : true);

  useEffect(() => { list.current?.focus(); return () => { (returnFocus.current as HTMLElement | null)?.focus?.(); }; }, []);

  const close = () => dispatch({ type: 'closePicker' });
  const enterFolder = () => { setInFolder(true); setSel([]); setCursor(0); list.current?.focus(); };

  const selectedPhotos = sel.map((k) => IN_FOLDER.find((r) => r.key === k)?.photoId).filter((x): x is number => x != null);
  const canOpen = mode === 'folder' ? inFolder || sel.includes('folder') : inFolder ? selectedPhotos.length > 0 : sel.includes('folder');
  const openLabel = mode === 'files' && !inFolder ? 'Open' : mode === 'folder' ? 'Choose' : `Open${selectedPhotos.length > 1 ? ` ${selectedPhotos.length}` : ''}`;

  const open = () => {
    if (!canOpen) return;
    if (mode === 'folder') {
      dispatch({ type: 'attach', attachment: { kind: 'folder', name: FOLDER_NAME, photoIds: PHOTOS.map((p) => p.id) } });
      if (forSlot) dispatch({ type: 'send' });
    } else if (!inFolder) {
      enterFolder();
    } else {
      dispatch({ type: 'attach', attachment: { kind: 'files', photoIds: selectedPhotos } });
      if (forSlot) dispatch({ type: 'send' });
    }
  };

  const clickRow = (r: Row, i: number, e: MouseEvent) => {
    if (!selectable(r)) return;
    setCursor(i);
    if (mode === 'files' && inFolder && (e.metaKey || e.ctrlKey)) {
      setSel((cur) => (cur.includes(r.key) ? cur.filter((k) => k !== r.key) : [...cur, r.key]));
    } else if (mode === 'files' && inFolder && e.shiftKey && sel.length) {
      const anchor = rows.findIndex((x) => x.key === sel[sel.length - 1]);
      const [a, b] = [Math.min(anchor, i), Math.max(anchor, i)];
      setSel(rows.slice(a, b + 1).map((x) => x.key));
    } else {
      setSel([r.key]);
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') { // keep focus inside the panel
      const f = [...panel.current!.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]')];
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  };
  const onListKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      let i = cursor;
      do { i = Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))); } while (!selectable(rows[i]) && i > 0 && i < rows.length - 1);
      if (!selectable(rows[i])) return;
      setCursor(i);
      setSel((cur) => (e.shiftKey && mode === 'files' && inFolder ? [...new Set([...cur, rows[i].key])] : [rows[i].key]));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!inFolder && sel.includes('folder') && mode === 'files') enterFolder(); else open();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a' && mode === 'files' && inFolder) {
      e.preventDefault(); setSel(IN_FOLDER.map((r) => r.key));
    }
  };

  return (
    <div className="picker-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <FocusTrap><div ref={panel} className="picker" role="dialog" aria-modal="true" aria-label={mode === 'folder' ? 'Choose a folder' : 'Choose photos'} onKeyDown={onKey}>
        <aside className="picker-side" aria-label="Locations">
          <button type="button" tabIndex={-1}><Clock /> Recents</button>
          <button type="button" tabIndex={-1}><Users /> Shared</button>
          <p>Favorites</p>
          <button type="button" tabIndex={-1}><FileText /> Documents</button>
          <button type="button" tabIndex={-1}><Monitor /> Desktop</button>
          <button type="button" tabIndex={-1} className="is-on" onClick={() => { setInFolder(false); setSel([]); }}><Download /> Downloads</button>
          <p>Locations</p>
          <button type="button" tabIndex={-1}><Cloud /> iCloud Drive</button>
          <button type="button" tabIndex={-1}><HardDrive /> Install Ace</button>
        </aside>
        <div className="picker-main">
          <div className="picker-toolbar">
            <span className="picker-nav">
              <button type="button" aria-label="Back" disabled={!inFolder} onClick={() => { setInFolder(false); setSel(['folder']); setCursor(0); }}><ChevronLeft /></button>
              <button type="button" aria-label="Forward" disabled><ChevronRight /></button>
            </span>
            <span className="picker-where"><Folder aria-hidden="true" />{inFolder ? FOLDER_NAME : 'Downloads'}<ChevronsUpDown aria-hidden="true" /></span>
            <span className="picker-search"><Search aria-hidden="true" /> Search</span>
          </div>
          <div className="picker-head" aria-hidden="true"><span>{inFolder ? 'Name' : 'Today'}</span><span>Size</span><span>Kind</span><span>Date Added</span></div>
          <div ref={list} className="picker-list" role="listbox" aria-multiselectable={mode === 'files' && inFolder} aria-label={inFolder ? FOLDER_NAME : 'Downloads'}
            tabIndex={0} aria-activedescendant={`row-${rows[cursor]?.key}`} onKeyDown={onListKey}>
            {rows.map((r, i) => (
              <div key={r.key} id={`row-${r.key}`} role="option" aria-selected={sel.includes(r.key)} aria-disabled={!selectable(r)}
                className={`picker-row${sel.includes(r.key) ? ' is-sel' : ''}${!selectable(r) ? ' is-dim' : ''}`}
                onClick={(e) => clickRow(r, i, e)}
                onDoubleClick={() => { if (r.folder) { mode === 'files' ? enterFolder() : open(); } else if (selectable(r)) open(); }}>
                <span className="picker-name">
                  {r.folder ? <Folder className="picker-folder" aria-hidden="true" /> : r.photoId ? <img src={PHOTOS.find((p) => p.id === r.photoId)!.src} alt="" /> : <FileText aria-hidden="true" />}
                  {r.private ? <i className="picker-redacted" aria-label="Hidden file name" /> : r.name}
                </span>
                <span>{r.size}</span><span>{r.kind}</span><span title={r.date}>{r.date}</span>
              </div>
            ))}
          </div>
          <div className="picker-foot">
            <span className="picker-tip">
              {mode === 'files' && inFolder ? 'Hold ⌘ to choose more than one, or press ⌘A for all' : mode === 'files' ? 'Open the folder to choose photos' : 'Ace will look at every photo in the folder'}
            </span>
            <button type="button" className="mac-btn" onClick={close}>Cancel</button>
            <button type="button" className="mac-btn is-default" disabled={!canOpen} onClick={open}>{openLabel}</button>
          </div>
        </div>
      </div></FocusTrap>
    </div>
  );
}
