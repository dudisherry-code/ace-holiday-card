/*
  A small popover anchored to its trigger. Fixed-positioned so a scrolling
  toolbar never clips it. Closes on Esc or an outside click, and returns focus.
*/
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function Popover({ label, trigger, children, width = 260, className = '' }: { label: string; trigger: ReactNode; children: (close: () => void) => ReactNode; width?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = () => { setOpen(false); btn.current?.focus(); };

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left + r.width / 2 - width / 2), window.innerWidth - width - 8);
    setPos({ top: r.bottom + 8, left });
  }, [open, width]);

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    window.addEventListener('mousedown', off); window.addEventListener('keydown', esc, true);
    return () => { window.removeEventListener('mousedown', off); window.removeEventListener('keydown', esc, true); };
  }, [open]);

  return (
    <>
      <button ref={btn} type="button" className={`pop-trigger ${className}${open ? ' is-open' : ''}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        {trigger}<ChevronDown className="pop-caret" aria-hidden="true" />
      </button>
      {open && pos && (
        <div ref={panel} className="popover" role="dialog" aria-label={label} style={{ top: pos.top, left: pos.left, width }}>
          {children(close)}
        </div>
      )}
    </>
  );
}
