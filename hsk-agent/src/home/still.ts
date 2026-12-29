// Whether things may move on the home page: not when the system asks for less motion, and not after "Turn motion off"
// at the foot of the page (kept in this browser). The stylesheet reads the same switch from <html data-still>.
import { useSyncExternalStore } from 'react';

const KEY = 'moa.still';
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const subs = new Set<() => void>();
const say = () => subs.forEach((f) => f());
try { if (localStorage.getItem(KEY) === '1') root.dataset.still = ''; } catch { /* storage unavailable */ }
calm.addEventListener('change', say);

export const moving = () => !calm.matches && root.dataset.still === undefined;
/** The system itself asks for stillness: the switch then has nothing to do. */
export const systemStill = () => calm.matches;
export function setStill(on: boolean): void {
  if (on) root.dataset.still = ''; else delete root.dataset.still;
  try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* this visit only */ }
  say();
}
export const useMoving = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, moving);
