// Just enough of a page to mount the real Harbor table: a tree, focus that is lost with the element
// holding it, keys that bubble from the focused element, and frames that advance only when asked.
type Handler = (e: Fake) => void;
interface Fake { target: Node; key?: string; preventDefault(): void }

export class Node {
  parent: Node | null = null;
  children: Node[] = [];
  id = '';
  className = '';
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  tabIndex?: number;
  hidden = false;
  disabled = false;
  scrollTop = 0;
  offsetLeft = 0;
  offsetTop = 0;
  offsetWidth = 40;
  offsetHeight = 40;
  clientHeight = 400;
  onclick?: Handler;
  handlers: Record<string, Handler[]> = {};
  style: Record<string, unknown> = { setProperty() {} };
  constructor(private page: Page, public tag: string, private own = '') {}

  get textContent(): string { return this.own + this.children.map((c) => c.textContent).join(''); }
  set textContent(text: string) { this.replaceChildren(); this.own = text; }
  markup = '';
  set innerHTML(html: string) { this.replaceChildren(new Node(this.page, 'svg')); this.markup = html; }
  get firstElementChild(): Node | null { return this.children.find((c) => c.tag !== '#text') ?? null; }
  get isConnected(): boolean { return this === this.page.body || !!this.parent?.isConnected; }
  classList = {
    add: (...names: string[]) => { for (const n of names) if (!this.has(n)) this.className = `${this.className} ${n}`.trim(); },
    remove: (...names: string[]) => { this.className = this.className.split(' ').filter((n) => !names.includes(n)).join(' '); },
    toggle: (name: string, on: boolean) => { if (on) this.classList.add(name); else this.classList.remove(name); },
  };
  has = (name: string) => this.className.split(' ').includes(name);
  setAttribute(k: string, v: string) { this.attributes[k] = v; }
  getAttribute(k: string) { return this.attributes[k] ?? null; }
  append(...nodes: (Node | string)[]) {
    for (const n of nodes) {
      const node = typeof n === 'string' ? new Node(this.page, '#text', n) : n;
      node.remove();
      node.parent = this;
      this.children.push(node);
    }
  }
  replaceChildren(...nodes: (Node | string)[]) {
    this.own = '';
    for (const c of [...this.children]) c.remove();
    this.append(...nodes);
  }
  remove() {
    if (!this.parent) return;
    if (this.contains(this.page.activeElement)) this.page.activeElement = this.page.body;
    this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  contains(node: Node | null): boolean { return !!node && (node === this || this.contains(node.parent)); }
  all(): Node[] { return this.children.flatMap((c) => [c, ...c.all()]); }
  matches(selector: string): boolean {
    return selector.split(',').some((one) => {
      if (one.trim().startsWith('#')) return this.id === one.trim().slice(1);
      const free = !one.includes(':not(:disabled)');
      const [, tag, classes, , key, value] = one.replace(':not(:disabled)', '').trim().match(/^([a-z]*)((?:\.[\w-]+)*)(\[data-(\w+)="(.*)"\])?$/)!;
      return (!tag || this.tag === tag) && classes.split('.').filter(Boolean).every(this.has) &&
        (!key || this.dataset[key] === value) && (free || !this.disabled);
    });
  }
  querySelector(selector: string) { return this.all().find((n) => n.matches(selector)) ?? null; }
  querySelectorAll(selector: string) { return this.all().filter((n) => n.matches(selector)); }
  closest(selector: string): Node | null { return this.matches(selector) ? this : (this.parent?.closest(selector) ?? null); }
  focus() {
    const able = this.tabIndex !== undefined || (['button', 'input'].includes(this.tag) && !this.disabled);
    if (able && this.isConnected) this.page.activeElement = this;
  }
  addEventListener(type: string, run: Handler) { (this.handlers[type] ??= []).push(run); }
  removeEventListener(type: string, run: Handler) { this.handlers[type] = (this.handlers[type] ?? []).filter((h) => h !== run); }
  fire(type: string, key?: string) {
    const e: Fake = { target: this, key, preventDefault() {} };
    for (let at: Node | null = this; at; at = at.parent) for (const run of at.handlers[type] ?? []) run(e);
  }
  /** A mouse click: it moves the focus to the button, as Chrome does. */
  click() {
    if (this.disabled || !this.isConnected) throw Error(`cannot click ${this.textContent}`);
    this.fire('pointerdown');
    this.focus();
    this.onclick?.({ target: this, preventDefault() {} });
  }
  getBoundingClientRect() { return { left: 0, top: 0, right: 40, bottom: 40, width: 40, height: 40 }; }
}

export class Page {
  hidden = false;
  body = new Node(this, 'body');
  activeElement: Node = this.body;
  store = new Map<string, string>();
  private frames = new Map<number, (now: number) => void>();
  private now = 0;
  createElement = (tag: string) => new Node(this, tag);
  querySelector = () => null; // the app's own dialog
  addEventListener() {}
  removeEventListener() {}
  press(key: string) { this.activeElement.fire('keydown', key); }
  button(text: string) {
    const b = this.body.all().find((n) => n.tag === 'button' && n.textContent.startsWith(text));
    if (!b) throw Error(`no button "${text}"`);
    return b;
  }
  /** Let time pass, with the promises between frames. */
  async pass(ms: number) {
    for (const end = this.now + ms; this.now < end; ) {
      this.now += 50;
      const due = [...this.frames.values()];
      this.frames.clear();
      for (const run of due) run(this.now);
      for (let i = 0; i < 12; i++) await Promise.resolve();
    }
  }
  window = {
    matchMedia: () => ({ matches: true }), // reduced motion: positions change without tweening
    requestAnimationFrame: (run: (now: number) => void) => {
      this.frames.set(this.frames.size + 1, run);
      return this.frames.size;
    },
    cancelAnimationFrame: () => this.frames.clear(),
    localStorage: { getItem: (k: string) => this.store.get(k) ?? null, setItem: (k: string, v: string) => void this.store.set(k, v) },
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
  };
}

/** Run with this page in place of the globals, and put them back. */
export async function onPage(run: (page: Page, root: HTMLElement) => void | Promise<void>) {
  const page = new Page();
  const fakes = {
    document: page,
    window: page.window,
    getComputedStyle: () => ({ position: 'static' }),
    ResizeObserver: class { observe() {} disconnect() {} },
  };
  const before = Object.keys(fakes).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const);
  for (const [k, value] of Object.entries(fakes)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  try {
    const root = page.createElement('div');
    page.body.append(root);
    await run(page, root as unknown as HTMLElement);
  } finally {
    for (const [k, was] of before)
      if (was) Object.defineProperty(globalThis, k, was);
      else Reflect.deleteProperty(globalThis, k);
  }
}
