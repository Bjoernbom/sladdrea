type Child = Node | string | null | undefined | false;

/** Creates an element. Strings become text nodes, never markup. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k) e.append(k);
  return e;
}

/** Element holding TRUSTED markup (our own inline SVG only). */
export function art(cls: string, svg: string): HTMLSpanElement {
  const e = el('span', cls);
  e.innerHTML = svg;
  e.setAttribute('aria-hidden', 'true');
  return e;
}

export function button(cls: string, on: () => void, ...kids: Child[]): HTMLButtonElement {
  const b = el('button', cls, ...kids);
  b.type = 'button';
  b.addEventListener('click', on);
  return b;
}

export function toggle(label: string, on: boolean, change: (v: boolean) => void): { root: HTMLLabelElement; input: HTMLInputElement } {
  const input = el('input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.checked = on;
  input.addEventListener('change', () => change(input.checked));
  return { root: el('label', 'toggle', input, el('i'), el('span', '', label)), input };
}

/** Untrusted name: no control or bidi characters, at most 12 characters. */
export const cleanName = (s: unknown) =>
  Array.from((typeof s === 'string' ? s : '').replace(/[\p{C}\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trimStart()).slice(0, 12).join('');

export const ordinal = (n: number) => (n === 1 || n === 2 ? ':a' : ':e');

export function fmtTime(ms: number, decimals: 1 | 2 = 1): string {
  const unit = decimals === 1 ? 100 : 10;
  const t = Math.floor(Math.max(0, ms) / unit), per = 1000 / unit;
  const s = Math.floor(t / per);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')},${String(t % per).padStart(decimals, '0')}`;
}

export const store = {
  get(k: string): string | null { try { return localStorage.getItem('sladdrea.' + k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem('sladdrea.' + k, v); } catch { /* private mode */ } },
};
