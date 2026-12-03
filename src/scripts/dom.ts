/** Small DOM helpers. All user-supplied text is inserted with textContent — never innerHTML. */

type Attrs = Record<string, string | number | boolean | undefined | null>;
type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = String(value);
    else if (key === 'text') node.textContent = String(value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function $<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

export function $$<T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] {
  return [...root.querySelectorAll<T>(selector)];
}

export function setText(root: ParentNode, selector: string, text: string): void {
  const el = root.querySelector(selector);
  if (el) el.textContent = text;
}

/** Batches renders into one animation frame to keep input handling fast (INP). */
export function scheduler(fn: () => void): () => void {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fn();
    });
  };
}

/** Shows a transient status message in an aria-live region. */
export function flash(el: Element | null, message: string, ms = 4000): void {
  if (!el) return;
  el.textContent = message;
  window.setTimeout(() => {
    if (el.textContent === message) el.textContent = '';
  }, ms);
}

export interface Debounced {
  (): void;
  /** Runs a pending call immediately (e.g. before the page is hidden). */
  flush(): void;
  cancel(): void;
}

export function debounce(fn: () => void, ms: number): Debounced {
  let timer: number | undefined;
  const run = () => {
    timer = undefined;
    fn();
  };
  const debounced = (() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(run, ms);
  }) as Debounced;
  debounced.flush = () => {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    run();
  };
  debounced.cancel = () => {
    window.clearTimeout(timer);
    timer = undefined;
  };
  return debounced;
}

let toastTimer: number | undefined;

export function dismissToast(): void {
  window.clearTimeout(toastTimer);
  const el = document.getElementById('app-toast');
  if (!el) return;
  el.hidden = true;
  el.replaceChildren();
}

/**
 * Shows a message in the page-level toast (always in view, unlike inline status lines),
 * optionally with one action such as "Undo".
 */
export function toast(message: string, action?: { label: string; run: () => void }, ms = action ? 8000 : 4500): void {
  const el = document.getElementById('app-toast');
  if (!el) return;
  window.clearTimeout(toastTimer);
  const nodes: Node[] = [h('span', { text: message })];
  if (action) {
    const button = h('button', { type: 'button', class: 'btn min-h-9 shrink-0 bg-brand-500 px-3 py-1 text-slate-950', text: action.label });
    button.addEventListener('click', () => {
      dismissToast();
      action.run();
    });
    nodes.push(button);
  }
  el.replaceChildren(...nodes);
  el.hidden = false;
  toastTimer = window.setTimeout(dismissToast, ms);
}

let uid = 0;
export function uniqueDomId(prefix: string): string {
  uid += 1;
  return `${prefix}-${uid}`;
}

/** Tracks first interaction with a calculator once per page view. */
export function onFirstInteraction(root: Element, fn: () => void): void {
  const handler = () => {
    fn();
    root.removeEventListener('input', handler);
    root.removeEventListener('change', handler);
  };
  root.addEventListener('input', handler);
  root.addEventListener('change', handler);
}
