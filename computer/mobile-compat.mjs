// Compatibility shims for the pinned Android Node 18 host, before donor imports.
// Do not change the browser or resident swarm's own event implementation.
export function installMobileEventCompatibility(target = globalThis) {
  if (typeof target.CustomEvent === 'function') return false;
  if (typeof target.Event !== 'function') throw new Error('Mobile runtime missing Event');
  class CustomEvent extends target.Event {
    #detail;
    constructor(type, options = {}) {
      super(type, options ?? {});
      this.#detail = options?.detail ?? null;
    }
    get detail() { return this.#detail; }
  }
  Object.defineProperty(target, 'CustomEvent', {
    value: CustomEvent, configurable: true, writable: true
  });
  return true;
}
