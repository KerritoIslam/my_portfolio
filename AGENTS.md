# AGENTS.md

Portfolio of Amour Mohamed Islam — a static Vite + vanilla TypeScript single-page site. No backend, framework, database or CI. Content is drawn from the owner's CVs and verified repositories.

## Commands

- `npm install`
- `npm run dev` — Vite dev server
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — typecheck then production build to `dist/`
- `npm run preview` — serves `dist/` on port `4173` (`--strictPort`); rebuild before re-testing changes
- `npm run test:e2e` — Playwright suite using system Chrome; auto-starts or reuses the preview server

Playwright requires Google Chrome installed. Tests live in `tests/portfolio.spec.ts`; config defines `desktop` (1440×900), `tablet` (1024×768) and `mobile` (390×844 touch) projects. Never delete or weaken checks to make a failing test pass — fix the site or update the expectation to match intentional behavior.

## Layout

- `index.html` — all markup and inline SVG. Section ids: `home`, `about`, `capabilities`, `work`, `ai`, `experience`, `contact`. If adding/renaming a section, update `#nav-links`, `SECTION_IDS` in `src/modules/navigation.ts`, and relevant scrollspy tests.
- `src/main.ts` — imports latin font CSS, `styles/main.css`, then initializes modules and sets `#year`.
- `src/data/projects.ts` — single source of truth for project dialog content. Array order defines `01 / 09` index and prev/next wrapping. Keep labels, categories, honesty notes and links grounded.
- `src/modules/` — vanilla TS:
  - `navigation.ts`: scroll progress, header state, scrollspy, mobile menu focus trap + Escape + link close, copy-email, `project:open` closes menu.
  - `motion.ts`: IntersectionObserver reveals (`[data-reveal]` → `.is-visible`), GSAP hero timeline, pointer parallax. Reduced motion / no IO adds `.is-visible` to all immediately.
  - `capabilities.ts` / `pipeline.ts`: ARIA tablists with roving tabindex and Arrow/Home/End keys.
  - `projects.ts`: filters via `.is-filtered-out`, dialog rendering, prev/next wrap, focus trap, close on Escape/backdrop/button, focus restore, body class `is-dialog-open`.
  - `rlLab.ts`: Canvas 2D racing recreation with track, sensors, racing line, checkpoints, pure-pursuit car, lap/speed/observation readouts. Autoplay pauses offscreen/hidden; reduced motion renders a static frame with the play button disabled.
  - `cursor.ts`: builds `.kunai` + `#cursor-wind` and `body.has-custom-cursor` only when `pointer: fine` and motion is allowed; hidden (`opacity: 0`) until first pointer movement. Moves both nodes into the open `#project-dialog` top layer on `project:open` and restores them to `body` on close so the cursor stays above the dialog; full-screen wind canvas draws a few short, low-alpha streaks only on fast sweeps.
  - `ambient.ts`: background wind streaks on `#ambient-canvas`; disabled for reduced motion/hidden tabs.
- `src/styles/` — imported in order from `main.css`: `tokens.css` → `base.css` → `layout.css` → `components.css` → `sections.css` → `cursor.css` → `responsive.css`. Later files override earlier ones; put responsive/reduced-motion overrides in `responsive.css`.
- `public/` — copied verbatim into `dist/`. Assets are referenced with relative `./assets/...`, `./cv/...`, `./favicon.svg`, `./og-image.jpg`. Keep new raster assets optimized WebP; no asset folders outside `public/`.
- `archive/ami_redline_portfolio.html` — legacy single-file predecessor, not built/served. Do not edit unless asked.
- Root `Amour_Mohamed_Islam_CV*.pdf` are standalone artifacts; `public/cv/` holds the served copies. Don't regenerate from HTML.
- `README.md` and `CREDITS.md` document stack, provenance and third-party credits. Update them when adding dependencies/assets.

## Editing rules

- **Content honesty:** no invented metrics, roles, screenshots, testimonials or project claims. Keep project labels/categories (`data-category`) consistent with `src/data/projects.ts`. Walsey's verified-status limits (no LEDDMX frame sent, Windows BLE not hardware-validated, no wake-word model; Android GATT connection confirmed) must stay explicit. APEX RL must remain labelled a browser recreation of the Python project. No fake VALORANT ranks/protocols/agents/loadouts.
- **Media:** VALORANT Omen/Icebox/Ascent art is © Riot Games via valorant-api.com; keep the footer credit and `CREDITS.md` current. Amerli store screens come from the live Play listing; do not fabricate app screenshots.
- **Encoding:** files are UTF-8 and contain Unicode (`—`, `×`, `↗`, `°`, `…`). Edit with UTF-8-safe tools; avoid PowerShell `Get-Content`/`Set-Content` round-trips on HTML/TS/CSS.
- **CSS:**
  - Keep design tokens in `tokens.css`; avoid hardcoded colors where a token exists.
  - `.ticker-track` animates `translateX(-50%)`; keep its items duplicated as two identical halves.
  - Reveal elements use `data-reveal` (hidden until `.is-visible`); new sections need `data-reveal` to animate in and must also be added to reduced-motion/IO handling implicitly via the selector.
  - **Header backdrop-filter:** at `max-width: 960px` `responsive.css` sets `.site-header { backdrop-filter: none }` because `backdrop-filter` creates a containing block that breaks the fixed full-screen mobile nav. Do not remove that override; use the header's solid background there.
  - On mobile `≤560px`, `.ai-panel-head` is `position: relative; display: block` with the status badge absolutely positioned so long panel titles get full width. Keep this if editing AI panel headers.
  - Custom cursor/wind only on fine pointers and not reduced motion. Keep `@media (prefers-reduced-motion: reduce)` overrides and JS early exits. Keep `.kunai`/`#cursor-wind` initial opacity `0` until pointer movement. Keep the `project:open`/dialog `close` portal in `cursor.ts`: native `<dialog>` renders in the top layer above any z-index, and styles for the portal rely on `body.has-custom-cursor .kunai` (the dialog is inside `body`).
  - Preserve `.rl-obs { overflow-wrap: anywhere }` so the observation vector wraps on narrow screens.
- **Accessibility:** keep skip link, landmarks, focus-visible styles, ARIA tablist wiring, menu/dialog focus traps, Escape handling and focus restoration. Keep contrast at WCAG AA (axe must report zero violations); small footer/credit text must stay on accessible muted colors (`--muted`), and red on cream uses `--red-deep`.
- **JS:** modules are initialized once from `main.ts`; avoid framework additions. Respect `prefers-reduced-motion` and `pointer: fine` gates. Dialog content is generated from `projects.ts`; update data there rather than duplicating markup. New interactive elements inside project cards should use `data-open-project` or preserve the `.project-card` click fallback.
- **Tests:** update/extend `tests/portfolio.spec.ts` when behavior changes. Current suite covers load/console/overflow/broken images, scrollspy, mobile menu focus, tabs, filters, dialog, backdrop, copy email, cursor (incl. wind paint and dialog top-layer portal), RL lap/toggles, reduced motion and axe. Long RL and reduced-motion checks run on desktop only; mobile menu check runs on mobile only.
- **Build:** `base: './'` in `vite.config.ts` supports subpath deployment; keep asset links relative so `dist/` stays portable. Keep `dist/`, `test-results/` and `playwright-report/` out of source edits (they are gitignored and regenerated).
