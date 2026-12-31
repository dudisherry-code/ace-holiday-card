/*
  The guided demo drives the real prototype: it finds real controls, clicks
  them and types into real fields, so the state is always the app's own.
  In fast mode (replaying earlier steps) it skips typing and highlights.
*/
import { speed } from './pace';

export class Abort extends Error {}

/** Where the simulated cursor is, shared by every driver so it moves on from its last spot. */
const cursor = { x: -1, y: -1 };
const moveCursor = (x: number, y: number, ms: number, click = false) => window.dispatchEvent(new CustomEvent('demo-cursor', { detail: { x, y, ms, click } }));
export const hideCursor = () => { cursor.x = -1; window.dispatchEvent(new CustomEvent('demo-cursor', { detail: null })); };

export type Target = string | RegExp | { sel: string; text?: string | RegExp; index?: number };
export type Driver = ReturnType<typeof makeDriver>;

const CLICKABLE = 'button,[role=radio],[role=tab],[role=option],[role=menuitem],[role=listitem],a,label';
const visible = (e: Element) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
const enabled = (e: Element) => !(e as HTMLButtonElement).disabled && e.getAttribute('aria-disabled') !== 'true';
const inDemoUi = (e: Element) => !!e.closest('.demo-bar');
const matches = (e: Element, t: string | RegExp) => {
  const text = (e.textContent ?? '').replace(/\s+/g, ' ').trim();
  const label = e.getAttribute('aria-label') ?? '';
  return typeof t === 'string' ? text === t || label === t : t.test(text) || t.test(label);
};

export function find(t: Target): HTMLElement | null {
  const spec = typeof t === 'object' && !(t instanceof RegExp) ? t : { sel: CLICKABLE, text: t };
  const all = [...document.querySelectorAll<HTMLElement>(spec.sel)].filter((e) => visible(e) && enabled(e) && !inDemoUi(e));
  const hits = spec.text === undefined ? all : all.filter((e) => matches(e, spec.text!));
  return hits.at(spec.index ?? 0) ?? null;  // a negative index counts from the end (the newest)
}

export function makeDriver(token: { cancelled: boolean }, fast: boolean) {
  const check = () => { if (token.cancelled) throw new Abort(); };
  const sleep = async (n: number) => {
    check();
    if (fast) n = Math.min(n, 16); else n = n / speed();
    const end = performance.now() + n;
    while (performance.now() < end) { await new Promise((r) => setTimeout(r, Math.min(50, end - performance.now()))); check(); }
  };
  async function waitFor<T>(fn: () => T | null | undefined | false, timeout = 20000): Promise<T> {
    const end = performance.now() + timeout;
    for (;;) {
      check();
      const v = fn();
      if (v) return v as T;
      if (performance.now() > end) throw new Error('the walkthrough timed out waiting for the interface');
      await new Promise((r) => setTimeout(r, fast ? 16 : 40));
    }
  }
  const ring = (el: Element | null) => window.dispatchEvent(new CustomEvent('demo-ring', { detail: el }));
  /** Scroll the target into view, glide the cursor to it, then highlight it briefly. */
  const focusOn = async (el: HTMLElement, hold = 320) => {
    el.scrollIntoView({ block: 'nearest', behavior: fast ? 'auto' : 'smooth' });
    if (fast) return;
    await sleep(260);
    const b = el.getBoundingClientRect();
    const x = b.left + Math.min(b.width / 2, 60), y = b.top + b.height / 2;
    const from = cursor.x < 0 ? { x: innerWidth * 0.62, y: innerHeight * 0.7 } : cursor;
    if (cursor.x < 0) { moveCursor(from.x, from.y, 0); await sleep(30); }
    const dist = Math.hypot(x - from.x, y - from.y);
    const t = Math.round(Math.max(260, Math.min(820, dist * 0.9)) / speed());
    moveCursor(x, y, t); cursor.x = x; cursor.y = y;
    await sleep(t * speed() + 40);
    ring(el);
    await sleep(hold);
  };

  return {
    sleep, waitFor, find,
    /** Wait until a control exists, point at it, then click it. */
    async click(t: Target, after = 380) {
      const el = await waitFor(() => find(t));
      await focusOn(el);
      if (!fast) moveCursor(cursor.x, cursor.y, 0, true);
      el.click();
      ring(null);
      await sleep(after);
      return el;
    },
    /** Type into a real input or textarea, one character at a time. */
    async type(sel: string, text: string, opts: { append?: boolean; submit?: boolean } = {}) {
      const el = await waitFor(() => { const e = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(sel); return e && visible(e) ? e : null; });
      await focusOn(el, 200);
      el.focus();
      // In an unfocused window focus() fires no event, so the field wouldn't know it is active.
      if (!document.hasFocus()) el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!;
      const start = opts.append ? el.value : '';
      const put = (v: string) => { setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      if (fast || !text) put(start + text);
      else for (let i = 1; i <= text.length; i++) { put(start + text.slice(0, i)); await sleep(text[i - 1] === ' ' ? 45 : 30); }
      ring(null);
      if (opts.submit) { await sleep(250); el.form?.requestSubmit(); }
      await sleep(200);
      return el;
    },
    /** Wait for something to appear, such as a generated card. */
    async until(t: Target | (() => unknown), timeout?: number) {
      return waitFor(() => (typeof t === 'function' ? (t as () => unknown)() : find(t)), timeout);
    },
    exists: (sel: string) => [...document.querySelectorAll(sel)].some(visible),
    /** Bring something into view at reading pace, e.g. the start of a long answer. */
    async scrollTo(sel: string) {
      const el = await waitFor(() => document.querySelector<HTMLElement>(sel));
      el.scrollIntoView({ block: 'start', behavior: fast ? 'auto' : 'smooth' });
      await sleep(fast ? 0 : 700);
    },
  };
}
