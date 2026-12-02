# rubinobs-animations

Interactive, physically accurate outreach animations of the Vera C. Rubin Observatory, the Simonyi Survey Telescope and the LSST Camera (LSSTCam).

**Live site:** https://aboucaud.github.io/rubinobs-animations/ (rebuilt automatically on every push to `main`)

## Stack

- [Three.js](https://threejs.org) (WebGL 2) + TypeScript, built with [Vite](https://vitejs.dev) into a static site
- lil-gui controls; no glow or bloom effect (project rule): stars and light spots are flat, sharp discs

## Languages

English, French and Spanish (`EN · FR · ES` at the top of every page; `?lang=fr` in a link; otherwise the browser's language). The code writes English; `src/i18n.ts` translates the text as it appears on the page from `src/i18n/fr.json` and `src/i18n/es.json`, keyed by the English text. The film's burnt-in titles are in English.

## Physics

Light paths come from a sequential ray tracer (`src/optics/`) driven by the Rubin optical prescription from [batoid](https://github.com/jmeyers314/batoid) (`LSST_{u,g,r,i,z,y}.yaml`). It handles conic and aspheric mirrors, refraction in fused silica (Sellmeier index), and the batoid LTS-213 baffle and spider obscurations. `tools/validate.ts` checks it against batoid reference traces: every test ray lands at the same position (0.000 nm error), the same rays are vignetted, and centroids agree in all six bands.

The focal-plane layout (rafts, e2v/ITL CCDs, corner guiders and wavefront sensors) follows `obs_lsst`.

## Development

```bash
npm install
npm run dev        # local dev server
npm run build      # type-check + static site in dist/
npm run preview    # serve dist/ on http://localhost:4173
npm run validate   # compare the ray tracer with batoid (fails on any disagreement; run in CI)
```

Tools (`tools/`):

| Script | What it does |
|---|---|
| `validate.ts` | ray tracer vs batoid: individual rays (positions, vignetting) and star centroids in all bands |
| `export_prescription.py` | regenerates `src/data/prescription.json` from batoid (`pip install batoid`) |
| `filter_colours.py` | regenerates `src/data/filter_colours.json` from the lsst/throughputs filter curves (downloaded on first use into `tools/throughputs/`, not versioned) |
| `shot.cjs` | screenshot of a page with software WebGL, against `npm run preview`: `node tools/shot.cjs telescope.html name "__rubin.goView('Focal plane')"` → `shots/name.png`; add `"" 4000 phone` or `phone-land` for a phone in portrait or landscape |
| `smoke.cjs` | `npm run smoke`, after `npm run build`: opens every page in English, French and Spanish headless (software WebGL) and fails on an exception, a console error, a missing file of the site or a 3D page that never draws; requests to other hosts (the videos) are blocked. CI runs it before deploying. |
| `film.cjs` | renders the `film-3d.html` page, against `npm run preview`: `draft` (quick preview with titles), `master` (the long 1080p render, without text, resumable), `titles` (each title as a transparent image, in `en`, `fr`, `es` or `all`) and `compose` (master + titles + closing card → `shots/film.webm` AV1 and `shots/film.mp4` H.264; `shots/film.fr.*`, `shots/film.es.*` in French and Spanish), `loop` (the home-page loop). Changing a title only needs `titles` + `compose`. Step-by-step local guide, dependencies included: [`docs/film-rendering.md`](docs/film-rendering.md). |
| `i18n.cjs` | translation check, against `npm run dev`: `node tools/i18n.cjs fr` drives every page in French (or `es`) and lists the texts with no translation |
| `zfight-image.cjs`, `zfight.cjs` | find rendering glitches in the film, against `npm run dev`: `zfight-image.cjs 1280x720 6 12 …` renders each time twice with the near plane moved and marks the flickering pixels in magenta (`shots/zfight/`); `zfight.cjs 6 20` lists coplanar faces of different materials in the camera and the parts that poke out of the camera body |

## Pages

| Page | Source | What it shows |
|---|---|---|
| `pages/index.html` | landing page | links to every animation |
| `pages/about.html` | static page | who made the animations, what is exact and what is schematic, credits, how to cite, how to report an error; linked from the footers of the landing and film pages |
| `pages/telescope.html` | `src/apps/telescope.ts` | the Simonyi telescope with a live ray trace from the sky to the focal plane |
| `pages/camera.html` | `src/apps/camera.ts` | LSSTCam: exploded view, light through L1–L3, filter exchange, shutter, exposure and readout |
| `pages/filters.html` | `src/apps/filters.ts` | the filter exchange system (carousel + autochanger), step by step with real timings |
| `pages/observatory.html` | `src/apps/observatory.ts` | the summit, the rotating dome and the survey, from day to night. Not linked from the landing page while it is reworked (Nov 2026): online at its address, with a "work in progress" note |
| `pages/film.html` | `src/media.ts` | the film as a video (47 s), linked from the landing page, whose banner plays a 10 s loop of it. The videos are hosted outside the repository; their addresses are in `src/media.ts` |
| `pages/film-3d.html` | `src/apps/film.ts` | the same film computed live in 3D, and the page `tools/film.cjs` renders the videos from: filter exchange, the camera built around it, its descent into the telescope, starlight down to the focal plane |

Project notes for contributors and Claude Code (conventions, the two rules to keep the optimisations working): `CLAUDE.md`.

Shared modules: `src/optics/` (ray tracer), `src/scene/` (telescope, camera, filter exchanger, focal plane, observatory, rays, materials, band colours) and `src/apps/common.ts` (renderer, labels, camera tweens, cutaway plane).

## Presentation mode (demonstrations)

Add `?present` to a page's address (or click **⛶ Present**, or press **P**): larger panels readable from a
few metres, no settings menu, full screen when started from the button or the key, and after 90 s without
input the page tours its preset views, in an order that leads smoothly from one to the next, until someone touches the screen. Keys, in both modes:
**u g r i z y** choose a filter, **Space** starts the page's main action, **← →** change view,
**F** full screen, **H** (or **?**) the list of shortcuts for the page, **Esc** closes it or leaves the presentation mode.

## Performance

- **Models.** The geometry is procedural and made of thousands of small parts. Once built, the static meshes of every rigid assembly are merged into one mesh per material (`src/scene/optimize.ts`); moving parts (filters, carousel clamps, autochanger, shutter blades, dome doors and vents) stay separate. This cuts draw calls per frame by 5–7× (telescope page: ≈ 2,000 → ≈ 300). Terrain road lookups use a spatial grid (exact same heights, ≈ 2.4× faster).
- **Ray traces.** Rays are streamed into compact typed arrays as they are traced (shared vertices + index pairs, 24 bytes per vertex), GPU buffers are re-used between updates, and slider changes are traced at most once per frame. Baked traces are kept in an LRU cache with a 2 MB budget, so returning to a configuration already seen is free while memory stays bounded. One `Rubin` instance is kept per band.

## Status

- Exact: optical surfaces (M1–M3, L1–L3, filters per band), baffles and spider, focal-plane layout, camera body radius.
- Scale: standing adults (1.65–1.78 m, `src/scene/human.ts`) on the azimuth platform (telescope page), beside the camera cart (camera page), at the drum entrance and on the telescope floor (observatory page).
- Schematic: the mount (TMA), mirror cell, centre section and camera internals (carousel sockets, autochanger rails, shutter frame, cryostat interior, utility trunk), dome and summit buildings. These will be replaced as better geometry (NOIRLab CAD, LSSTCam drawings) becomes available.

## References

Every repository, document, data set and visual reference the animations are built from is listed in [REFERENCES.md](REFERENCES.md).

## Licence

Copyright (c) 2026, Centre National de la Recherche Scientifique (CNRS).

- **Code:** MIT ([LICENSE](LICENSE)).
- **Content** (the film and its loop, posters, thumbnails, site icon, screenshots and page texts): CC BY 4.0 ([LICENSE-CONTENT.md](LICENSE-CONTENT.md), with a suggested credit line).

Names and third-party data keep their own terms, listed in [LICENSE-CONTENT.md](LICENSE-CONTENT.md). This is not an official Rubin Observatory product.
