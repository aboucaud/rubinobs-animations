# CLAUDE.md — project memory

Interactive Three.js + TypeScript animations of the Rubin Observatory (Vite static site, deployed to
GitHub Pages from `main`). See README.md for pages, tools and commands.

## Before committing

```bash
npm run build      # tsc type-check + vite build
npm run validate   # ray tracer vs batoid; must print "OK" (CI runs it)
npm run smoke      # after build: every page in en/fr/es opens without error (CI runs it, ~2 min)
```

To check a page visually: `npm run preview`, then `node tools/shot.cjs <page>.html <name> "<js>"` → `shots/<name>.png`
(software WebGL: slow, but enough to compare before/after). Add `"" 4000 phone` or `"" 4000 phone-land` for a
phone in portrait (390×844) or landscape (844×390). Where playwright's own Chromium cannot be downloaded,
set `CHROME=/usr/bin/google-chrome` (and `NODE_PATH` to a global playwright install).

## Phone layout (Nov 2026): every UI change must keep it

Every page must stay usable on a phone in portrait and landscape: no panel may cover another one
(header, settings menu, info panel, inset, steps, bottom bar), and the animation keeps the middle of the screen.
- `initPhoneLayout()` (`src/phone.ts`, called by `createViewer`; a 2D page, and the landing, film and About
  pages, call it themselves, so they do not load three.js) is the single
  source of truth: it sets `body.phone` for narrow *or* short screens (`max-width: 720px, max-height: 500px`).
  Phone CSS keys on `body.phone`, never on its own `@media` width query; JS uses `isPhone()`.
- Settings menus come from `createGui()` (titled "Settings" on every page, closed by default on phones), not `new GUI()`.
  lil-gui 0.21 class names are `lil-root`, `lil-closed`, `lil-title`.
- `#info` shows only its key line on a phone: the `.band` line and any child with class `key`.
  Tapping it shows the rest. Put new essential state in a `.key` line, details in plain lines.
- Panels that sit above the bottom bar use `var(--bar-h)` (kept up to date by `initPhoneLayout`).
  In landscape the bar is one row that scrolls sideways.
- Bottom-bar buttons can carry a phone text: `<span class="long">…</span><span class="short">…</span>`.
  Two-way switches (`.seg`) and views on a bar mark their current choice with class `on` (teal outline); the filled teal button is the action.
  A page with the focal-plane inset (telescope) gives its bar class `beside-inset`; on phones the inset sits
  above the bar instead.
- Panels have `z-index: 2`, labels `1`: a label never draws over a panel.
- Before committing a UI change, take `phone` and `phone-land` shots of the pages it touches.

## Translations (Nov 2026): every new text needs French and Spanish

The site is in English, French and Spanish. Page code writes **English only**; `src/i18n.ts` (imported by
`common.ts`, the landing and the film page) translates text as it reaches the page — static HTML, `innerHTML`
updates, labels and their tips, lil-gui names, `title` attributes — from `src/i18n/fr.json` and `es.json`.
- Keys are the English text with white space collapsed, one text node at a time: `Shutter: <b>${x}</b>`
  gives the keys `Shutter:` and the value. Keep a phrase in one text node when its word order matters.
- Variable parts: `{0}`, `{1}` in a key (`"Exposing: {0} / 30 s"`); numbers in them get the language's
  decimal comma, other values are translated if they are keys. Generic `{0} · {1}` splits are last in the files.
- A new or changed English text must be added to **both** files in the same commit (changing an English
  text orphans its old key: remove it). Check with `npm run dev` (console: `i18n: no fr text for …`) or
  `node tools/i18n.cjs fr` / `es`, which drives every page and lists what is missing.
- Text drawn by CSS uses a variable set by `i18n.ts` (`--i18n-more`). `film-3d.html` has `data-no-translate`
  (the film is rendered from it in English). Official names: see the naming rules; French and Spanish
  forms in the dictionaries.
- French and Spanish texts are longer: take `phone` / `phone-land` shots with `?lang=fr` too.

## Code layout

- `pages/` — one HTML file per page (`index.html`, `telescope.html`, `film-3d.html`…). Vite's root is `pages/`
  and the built site is flat (`dist/telescope.html`), so page links are `./telescope.html`, assets `./thumbs/…`,
  `./favicon.svg`, and scripts `../src/…`. A new page is one file in `pages/` plus its name in `vite.config.ts`.
- `src/optics/` — sequential ray tracer (validated against batoid, do not change without `npm run validate`).
- `src/scene/` — procedural models (telescope, LSSTCam, filter exchanger, focal plane, observatory),
  materials, textures, rays, band colours (`bands.ts`: the single source for band colours and texts).
- `src/apps/` — one script per page. `common.ts` holds what every page shares: `createViewer`
  (renderer, scene, camera, controls, post-processing, resize), `createLabels`, `CameraTween`,
  `faceCutPlane`, `dotTexture`, `createGui`, `addChips` (views and presets as chips; returns a highlighter for pages that also pick a view from their bar); it uses `initPhoneLayout` / `isPhone` from `src/phone.ts`.
  A new page should be built on it, not copy boilerplate.
- `src/tokens.css` — shared design tokens (colours, radii, the self-hosted Inter font), imported by `style.css`
  and `landing.css`. One UI accent: Rubin teal (`--accent`); band colours are kept for light and filters.
  Filter buttons have three states: in the beam (filled band colour), available (outlined), not possible now
  (dashed). Text is 12 px minimum (11 px for labels and captions on phones).
- Every page's `<head>` has the favicon (`public/favicon.svg`), `theme-color`, a description and Open Graph /
  Twitter tags with an absolute `og:image` from `public/thumbs/` (a new page needs them too, and its thumbnail).
  The four animation pages also have `#loading` (their thumbnail under a veil, removed by `createViewer` after
  the first frame) and `#hint` (first-visit help, until the first drag or scroll; `localStorage` key `hint-seen`).
  `film-3d.html` has neither: it is the page the film is rendered from.
- Presentation mode (`initPresentation`, called by `createViewer`): `?present`, the header's "Present" button
  (hidden on phones) or P. Panels ×1.4 (CSS `zoom`), larger labels, no settings menu; after 90 s without input
  the page tours its views every 15 s, in the order the page gives `setTour`
  (chosen so each view leads smoothly to the next). Keys on every page: u g r i z y click the
  `#bar` band buttons, Space the `#bar` `.primary` button, ← → views, F full screen, H (or ?) the list of keys that work on the page, Esc closes it or leaves. A new page
  gets all of it by using `createViewer`, `setTour` for its views and those `#bar` conventions.
- `src/scene/human.ts` — `buildHuman(pos, lookAt, height)`: one-mesh standing figure (1.75 m reference)
  used for scale on the telescope, camera and observatory pages. Place figures where they do not hide
  the subject in the preset views, and outside any volume swept by a moving part.
- `src/scene/util.ts` — geometry helpers in the OCS-aligned frame (`ocs`, `lathe`, `lensSolid`, `tube`, `box`…).

## Performance design (Nov 2026): what is automatic, what to watch

The optimisations live in the building blocks, so new parts, pages and visual changes benefit from
them without redoing anything. Two rules must be respected when editing.

**Automatic**
- Static meshes are merged into one mesh per material by `mergeStatic` (`src/scene/optimize.ts`),
  called at the end of each model builder (telescope tube, each LSSTCam part, carousel, autochanger,
  filters, dome, drum, buildings). New static parts added in those builders are merged for free.
- Colours, materials, textures, shapes and lighting can change freely; a new material simply makes
  one more merged mesh. Transparent and instanced meshes are never merged.
- All rays go through `RayBuilder` / `RayBundle` (`src/scene/rays.ts`): compact indexed typed arrays,
  GPU buffers reused between updates. Use `Rubin.forBand(band)` rather than `new Rubin(band)`.

**Rule 1: a new moving part must be excluded from merging.**
Anything that moves, changes material, or is shown/hidden on its own after the build must be passed
in the `keep` list of the `mergeStatic(...)` call of its assembly (or live in a group that is in that
list, like `parts.blades` or the dome doors). Otherwise it is baked into the merged mesh and silently
stops moving. Referencing the object afterwards (position, material, visible) has no visible effect.
Safety net: under `npm run dev`, a baked mesh is locked and any later change to its transform,
`visible` or `material` throws `mergeStatic: "<name>" was baked into a merged mesh…`. So test
animations in dev mode and watch the console; the production build has no such check.

**Rule 2: a new input of a ray trace must be in the cache key.**
`src/apps/telescope.ts` caches baked traces in a `TraceCache` (LRU, 2 MB budget) keyed by every
setting that changes the trace (band, field angle, field direction, pattern, density). A new setting
that changes the trace (wavelength, fan angle, start height…) must be added to that key, or stale
bundles will be shown. The camera page caches one bundle per band (`traced` map).

**Pitfall: `cam.update()` resets visibilities.** `buildLSSTCam().update()` shows the camera body
whenever the camera is not exploded. A page that hides parts (the filters page hides the body)
must re-apply its visibility after every `cam.update()`: on the filters page always call
`refreshModel()`, never `cam.update()` alone. (Regression fixed in Nov 2026: the body covered
the filter during an exchange.)

**Pitfall: labels only touch the DOM when their visibility changes** (`createLabels` in
`common.ts`). Any per-element cached state must start consistent with the DOM (labels start hidden).

**Labels never overlap** (`createLabels`): every frame they are placed in the page's `rank` order
(ids, or titles for labels without an id; unlisted ones follow) and a label whose box would overlap
one already placed is skipped; phones show at most 6. A new label should be added to its page's
`rank` where it belongs in importance. Occlusion by raycasting was tried and rejected: 10–40 ms per
ray against the merged meshes (it would need a BVH, e.g. three-mesh-bvh).

**Measured effect** (software WebGL, so only draw calls and memory are meaningful):
draw calls per frame telescope 1978 → 298, camera 1200 → 260, filters 1051 → 187,
observatory 2564 → 658; peak JS heap during a dense ray-slider sweep 55.7 → ~24 MB.

**Tried and rejected:** `renderer.compileAsync` before the first frame compiled ~25 % more shader
programs than it saved (state mismatch with the composer's render target), so pages render the first
frame synchronously.

## Modelling rule: no coplanar faces (Nov 2026)

The glitches seen in the first 1080p film (grey/black flicker on the filter exchanger, stripes on
the L1–L2 barrel, notches at the trunk's end, parts showing through the camera body) were not a
renderer or depth-precision problem (near 0.02 m / far 2000 m is fine at these distances) but
**geometry**: two parts of different materials with a face in the same plane (a beam end flush
with a plate, vanes flush with a tube, a disc of exactly the skin's radius). The depth test cannot
decide between them, so the winner changes from pixel to pixel and from frame to frame.
- When parts touch, make one 1–2 mm smaller or recessed (see the comments "flush … z-fights" in
  `fes.ts`, `lsstcam.ts`, `telescope.ts`). Same for concentric cylinders: never the same radius.
- Everything inside LSSTCam must stay within the skin (r = 0.805 m) and in front of the back
  flange (z = 5.535 m); the body was lengthened to 5.565 m to cover the carousel ring.
- Check with `node tools/zfight-image.cjs 1280x720 <t…>` (flickering pixels in magenta) and
  `node tools/zfight.cjs <t…>` (coplanar faces, parts poking out of the body), against `npm run dev`.
  After the fixes: ~10–20 flickering pixels per 1280×720 frame in the opening (was 130–400),
  only scattered edge pixels elsewhere.

## Sources

Every repository, document, data set and visual reference the animations are built from is listed in
`REFERENCES.md` (moved out of the README in Nov 2026; the README only links to it). Add any new source
there in the same commit that uses it.

Licences (Dec 2026): code MIT (`LICENSE`), content CC BY 4.0 (`LICENSE-CONTENT.md`), both
"Copyright (c) 2026, Centre National de la Recherche Scientifique (CNRS)". A new source whose data ships
with the site must allow redistribution, and be listed under "Not covered" in `LICENSE-CONTENT.md`.
A new video file (a new language of the film, say) goes in its "Content means" list.

## Film (`film-3d.html`, `src/apps/film.ts`, `tools/film.cjs`; video pages: `film.html`, `src/media.ts`)

One scene (the telescope, with LSSTCam at its true place) driven by a single film time `t`:
`render(t)` sets every mechanism, the camera path and the caption for that instant, so frames can be
rendered in any order except for the filter exchange, which is replayed forward (rewinding resets it).
The storyboard is the data at the top of `film.ts`: `CAPTIONS`, `PATH` (camera keyframes, in the
camera model's frame `'cam'`, which follows it while it moves, or the telescope frame `'ota'`) and the
time ramps in `render`. The camera lies horizontally while it is assembled and turns upright before
the descent (an upright variant with side panels was tried and rejected). **The storyboard is agreed in
`docs/film-storyboard.md` first, with the user; the code then follows it.** The light slows down inside the camera (`SLOW`, `lightHead`) so its arrival on the CCDs is seen in the
close-up. The film reuses the scene builders, so model changes show up in it for free;
it re-applies its part visibility after `cam.update()` (see the pitfall above).
Final videos are built in two stages (`tools/film.cjs`): `master` renders the film once, without text
(`film-3d.html?notext`), in resumable 4 s segments; `titles` + `compose` then add the titles with ffmpeg, so
title or language changes cost minutes, not a new 3D render. Titles and closing card exist in English,
French and Spanish (`CAPTION_TEXTS`, `END_CARD_TEXTS`; `film-3d.html?lang=fr`), one video per language
(`film.webm`, `film.fr.webm`, `film.es.webm`): `media.ts` offers the page's language first, then English. Only scene changes need a new `master`.
Local rendering guide (dependencies, commands, what to rerun after which change): `docs/film-rendering.md`;
keep it in sync with `tools/film.cjs`.
On the site, `film.html` plays the rendered video and the landing page's banner a 10 s loop of it
(`mountVideo` in `src/media.ts`: AV1 then H.264, poster only with `prefers-reduced-motion`). The
videos are **hosted outside the repository** (they would grow the git history at every render): only
their addresses, all in `src/media.ts`, and the posters (`src/media/`) are in git. After a new
render, upload `shots/film.*` (the three languages) and `shots/film-loop.*` there; replace the posters only if the scene changed.

## Tools

- `tools/export_prescription.py` → `src/data/prescription.json` (needs batoid).
- `tools/filter_colours.py` → `src/data/filter_colours.json` (downloads lsst/throughputs on first use
  into `tools/throughputs/`, git-ignored).
