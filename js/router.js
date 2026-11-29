// Hash router helpers shared by views (kept separate to avoid import cycles with main.js).
let renderFn = null;
export const setRenderer = (fn) => { renderFn = fn; };

export function go(path) {
  const target = '#/' + path.replace(/^#?\/?/, '');
  if (location.hash === target) renderFn?.();
  else location.hash = target;
}

export const rerender = () => renderFn?.({ keepScroll: true });

export function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  return { path: path || '', query: Object.fromEntries(new URLSearchParams(qs || '')) };
}
