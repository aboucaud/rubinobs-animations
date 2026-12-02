// Phone layout, shared by every page: the 3D pages (through `createViewer` in apps/common.ts) and the
// landing, film and About pages, which import it directly so they do not load three.js.

/**
 * Phones, in portrait (narrow) or landscape (short). The single source of truth: it toggles
 * `body.phone`, which every phone rule in style.css and landing.css keys on, so CSS and JS always agree.
 */
const PHONE = window.matchMedia('(max-width: 720px), (max-height: 500px)');
export const isPhone = () => PHONE.matches;

/**
 * Phone layout for any page (3D or 2D). On a phone the #info panel shows only its key line
 * (`.band` and any `.key` child); tapping it shows the rest. `--bar-h` tracks the height of the
 * bottom #bar so panels can sit just above it.
 */
export function initPhoneLayout() {
  const apply = () => document.body.classList.toggle('phone', PHONE.matches);
  apply();
  PHONE.addEventListener('change', apply);
  document.getElementById('info')?.addEventListener('click', (e) => (e.currentTarget as HTMLElement).classList.toggle('open'));
  const bar = document.getElementById('bar');
  if (bar) new ResizeObserver(() => document.body.style.setProperty('--bar-h', `${bar.offsetHeight}px`)).observe(bar);
}
