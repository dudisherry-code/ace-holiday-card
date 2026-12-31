/*
  Modal dialog focus (WAI-ARIA APG): move focus inside on open, keep Tab and
  Shift+Tab inside while open, and return focus to the opener on close.
*/
import { createElement, useEffect, useRef, type ReactNode } from 'react';

const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useModal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  // Read during the first render, before React applies autoFocus inside the dialog.
  const openerRef = useRef<HTMLElement | null>(null);
  if (openerRef.current === null) openerRef.current = document.activeElement as HTMLElement | null;
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const opener = openerRef.current && !el.contains(openerRef.current) ? openerRef.current : null;
    const items = () => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.getClientRects().length > 0);
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>('[autofocus]') ?? items()[0] ?? el).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const list = items(); if (!list.length) return;
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !el.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !el.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      // Return focus to the opener, or the chat composer if the opener is gone.
      requestAnimationFrame(() => {
        // Still mounted (React remounts effects once in development): the dialog is open, keep focus in it.
        if (el.isConnected) return;
        if (opener && opener.isConnected && opener.getClientRects().length > 0) opener.focus();
        else document.querySelector<HTMLElement>('.chat-composer input, .composer textarea')?.focus();
      });
    };
  }, []);
  return ref;
}

/** Wrap a dialog element. Mounts with the dialog, so focus moves in and back out. */
export function FocusTrap({ children }: { children: ReactNode }) {
  const ref = useModal<HTMLDivElement>();
  return createElement('div', { ref, style: { display: 'contents' } }, children);
}
