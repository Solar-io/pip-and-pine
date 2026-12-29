// The Harbor test page with a little more selector support, for the big tables.
import { Node, onPage, type Page } from './harbor-dom';

class Rich extends Node {
  constructor(private sheet: Page, tag: string) {
    super(sheet, tag);
    Object.assign(this.classList, { contains: (name: string) => this.has(name) });
  }
  cloneNode() {
    const copy = new Rich(this.sheet, this.tag);
    copy.className = this.className;
    copy.attributes = { ...this.attributes };
    copy.textContent = this.textContent;
    return copy;
  }
  prepend(...nodes: Node[]) { this.insertBefore(nodes[0], this.children[0]); }
  insertBefore(node: Node, before?: Node | null) {
    const rest = before ? this.children.slice(this.children.indexOf(before)) : [];
    for (const n of rest) n.remove();
    this.append(node, ...rest);
  }
  removeAttribute(k: string) { delete this.attributes[k]; }
  // Drawings set as markup are one opaque node each; nothing looks inside them.
  override querySelectorAll(selector: string) { return this.all().filter(n => n instanceof Rich && n.matches(selector)); }
  override querySelector(selector: string) { return this.querySelectorAll(selector)[0] ?? null; }
  get lastElementChild() { return this.children.at(-1) ?? null; }
  override matches(selector: string): boolean {
    return selector.split(',').some(one => {
      const steps = one.trim().split(/\s+/);
      const is = (n: Node, step: string) => [...step.matchAll(/:not\((\.[\w-]+)\)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]|:([\w-]+)|^([a-z]+)/g)].every(([, not, name, key, value, state, tag]) => {
        if (not) return !n.has(not.slice(1));
        if (name) return n.has(name);
        if (key) {
          const got = key.startsWith('data-') ? n.dataset[key.slice(5)] : n.getAttribute(key) ?? undefined;
          return value === undefined ? got !== undefined : got === value;
        }
        if (state) return state === 'enabled' ? !n.disabled : state === 'focus-within';
        return n.tag === tag;
      });
      if (!is(this, steps.at(-1)!)) return false;
      let at: Node | null = this.parent;
      for (const step of steps.slice(0, -1).reverse()) {
        while (at && !is(at, step)) at = at.parent;
        if (!at) return false;
        at = at.parent;
      }
      return true;
    });
  }
}
export type Found = Rich;
export const onTable = (run: (page: Page, root: HTMLElement, find: (selector: string) => Rich[]) => void) => onPage((page) => {
  page.createElement = (tag: string) => new Rich(page, tag);
  Object.assign(page, { createElementNS: (_: string, tag: string) => new Rich(page, tag) });
  const root = page.createElement('div');
  page.body.append(root);
  return run(page, root as unknown as HTMLElement, selector => root.querySelectorAll(selector) as Rich[]);
});
