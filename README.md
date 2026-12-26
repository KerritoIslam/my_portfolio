# Amour Mohamed Islam — Portfolio

Personal portfolio for Amour Mohamed Islam, a mobile developer and applied AI engineer based in Boumerdes, Algeria. The site presents his published Flutter work, applied AI prototypes and engineering experience, with a VALORANT-inspired visual direction.

Built as a static, single-page application with Vite, vanilla TypeScript and modular CSS. There is no backend, database or runtime framework.

## Stack

- **Build:** [Vite](https://vite.dev/) 7 with TypeScript 5 (`target: es2022`, relative `base: './'`, single CSS bundle)
- **Runtime:** vanilla TypeScript modules in `src/modules/`; no UI framework
- **Motion:** [GSAP](https://gsap.com/) for the one-time hero intro timeline; CSS transitions/animations for hover states, reveals and scrolling
- **Fonts:** self-hosted via `@fontsource` — Barlow, Barlow Condensed, IBM Plex Mono (latin subsets only)
- **Graphics:** inline SVG for icons and schematic art; WebP images for VALORANT artwork, the APEX RL screenshot and Amerli store screens; a hand-drawn Canvas 2D recreation of the APEX RL environment and a Canvas wind-trail effect for the custom cursor
- **Tests:** Playwright with system Chrome and `@axe-core/playwright`

## Commands

```bash
npm install
npm run dev          # local Vite dev server
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + production build to dist/
npm run preview      # serve dist/ at http://localhost:4173
npm run test:e2e     # Playwright end-to-end + accessibility suite
```

`npm run preview` uses `--strictPort` on port `4173`. Playwright is configured to start it automatically for tests and to reuse an already-running preview server.

Playwright requires **Google Chrome** installed on the machine (`channel: 'chrome'`). Run `npx playwright install` only if you want bundled browsers; the config targets system Chrome.

## Structure

```text
index.html                     All markup: header, sections, project dialog, footer
src/
  main.ts                      Entry point: fonts, styles, module initialization, footer year
  data/projects.ts             Single source of truth for project cards' dialog content and order
  modules/
    navigation.ts              Scroll progress, header state, scrollspy, mobile menu, copy email
    motion.ts                  Scroll reveals, GSAP hero intro, pointer parallax
    capabilities.ts            Vertical capabilities tablist (click + keyboard)
    pipeline.ts                Walsey speech pipeline tablist (click + keyboard)
    projects.ts                Work filters, project dialog, prev/next, focus trap/restore
    rlLab.ts                   Canvas 2D APEX RL visualization, telemetry, toggles, lap counter
    cursor.ts                  Custom kunai cursor + subtle wind streaks (fine pointers only, portals into open dialog top layer)
    ambient.ts                 Background wind-streak canvas
  styles/
    main.css                   Imports all partials in cascade order
    tokens.css                 Colors, type stacks, spacing, easing, z-index variables
    base.css                   Reset, typography primitives, section scaffolding, reveal defaults
    layout.css                 Header, nav, hero, footer layout
    components.css             Buttons, tags, tabs, AI panels, RL lab, project cards, dialog
    sections.css               Section-specific backgrounds and compositions
    cursor.css                 Kunai cursor + wind canvas styles
    responsive.css             Breakpoints (1100 / 960 / 720 / 560 / 380px) + reduced motion
public/
  cv/                          Deployed CV PDFs (served at ./cv/...)
  assets/art/                  Omen, Icebox and Ascent artwork (WebP)
  assets/projects/             APEX RL screenshot, Amerli store screens, GrowPath/BSC marks, BrainerX course previews
  favicon.svg, og-image.jpg, robots.txt
tests/portfolio.spec.ts        End-to-end, interaction, reduced-motion, RL and axe checks
archive/ami_redline_portfolio.html   Archived single-file predecessor (not built or served)
playwright.config.ts           Desktop 1440×900, tablet 1024×768, mobile 390×844 projects
```

Root `Amour_Mohamed_Islam_CV.pdf` and `Amour_Mohamed_Islam_CV_Flutter.pdf` are standalone artifacts. The copies under `public/cv/` are the ones linked from the site.

## What is implemented

- **Hero** with animated title words, parallax Omen/Icebox art, an Omen agent quote label, live availability and location meta.
- **Profile** (cream editorial band) with positioning statement, background and current focus.
- **Capabilities** — five vertical tabs (Mobile Engineering, Architecture & State, Backend & Data, Applied AI, Delivery & Mentoring) with keyboard support (`ArrowUp/Down`, `Home/End`). Mobile Engineering includes the Algérie Télécom Boumerdes smart-support app; Delivery & Mentoring links to BrainerX, six course-slide previews and all eight public BrainerX course repositories.
- **Selected Work** — nine project cards with category filters (All, Published, R&D, Team, Academic, Product) and a native `<dialog>` detail view with prev/next wrapping, Escape/backdrop close, focus trapping and focus restoration.
- **Applied AI** — two deep dives:
  - **Walsey**: four-stage speech pipeline tabs, a verified-status note and a build summary covering what is implemented versus what is not hardware-validated.
  - **APEX RL**: a Canvas 2D recreation of the Python racing simulator, with sensor rays, racing line, checkpoints, live observation vector, speed and lap counter. Pause/resume and telemetry toggles work; animation pauses offscreen or in hidden tabs.
- **Experience** timeline and side panels, **Contact** actions with copy-email feedback, downloadable CVs and external links.
- **Custom kunai cursor + wind trail** on fine pointers, with `.has-custom-cursor` class, light/dark palette switching on cream sections, cursor visibility above the open project dialog (top-layer portal), accessible focus styles preserved, and full fallback on touch devices.
- **Reduced motion**: reveals are shown immediately, hero intro, ticker, ambient canvas, cursor and parallax are disabled; the RL lab renders a static frame with the play control disabled.

## Content provenance and honesty

- Content is drawn from the two CV PDFs and verified public repositories. No invented metrics, employers, job titles or screenshots are used.
- Every project is labelled by what it actually is (published product, personal R&D prototype, team build, academic project, product build). Filters are driven by the `data-category` attribute in `index.html`.
- **Walsey** explicitly states its limits: offline recognition, parser, planner and test suites are implemented; Android BLE GATT discovery/connection is hardware-confirmed; no LEDDMX frame has been sent to hardware, Windows BLE is not hardware-validated, and no wake-word model ships.
- **Amerli** store screens in the dialog come from the live Google Play listing. The dialog links to the listing and repository.
- **APEX RL** states on the panel and in the dialog that the browser visualization is a lightweight recreation illustrating the loop, while the real project is the Python/Pygame/Gymnasium implementation.
- No fake VALORANT terminology (ranks, protocols, agents, loadouts) is used. The visual direction is inspired by VALORANT; character/map artwork is credited to Riot Games. See [CREDITS.md](CREDITS.md).

## Accessibility

- Semantic landmarks and headings; skip link; visible `:focus-visible` rings.
- Mobile menu and project dialog trap keyboard focus, close on Escape, and restore focus; the menu uses `aria-expanded`, the dialog is a modal `<dialog>`.
- Tablists follow the WAI-ARIA tabs pattern with roving `tabindex` and arrow/Home/End navigation.
- Canvas visualizations are labelled and peripheral to text content; RL telemetry is mirrored in text readouts.
- `prefers-reduced-motion` overrides are defined in `src/styles/responsive.css`, with matching JS early exits in `motion.ts`, `cursor.ts`, `ambient.ts` and `rlLab.ts`.
- The Playwright suite runs axe (via `@axe-core/playwright`) on desktop, tablet and mobile and expects zero violations.

## Testing

```bash
npm run build
npm run test:e2e
```

Configured projects:

| Project | Viewport | Notes |
| --- | --- | --- |
| `desktop` | 1440×900 | Full interaction suite, RL lap test (~20s), clipboard, cursor, reduced motion, axe |
| `tablet` | 1024×768 | Layout overflow, scrollspy, tabs, filters, dialog, axe |
| `mobile` | 390×844 (`Pixel 7`, touch) | Layout overflow, mobile menu focus/navigation, tabs, filters, dialog, axe |

The suite checks console errors, broken images, horizontal overflow, nav scrollspy/scroll progress, mobile menu focus handling, capabilities and pipeline keyboard interactions, project filters, dialog focus trap/restoration, backdrop close, copy-email, custom cursor gating/wind painting/dialog top-layer portal, RL pause/resume/lap increment, reduced-motion behavior and axe results.

## Deployment

The build output is the static `dist/` directory. Because `vite.config.ts` sets `base: './'`, all asset URLs are relative, so `dist/` can be served from a domain root or a subpath (for example GitHub Pages) without configuration.

Pushing to `master` triggers `.github/workflows/deploy.yml`, which runs `npm ci`, `npm run build` and deploys `dist/` to GitHub Pages at <https://kerritoislam.github.io/my_portfolio/>. The workflow can also be run manually from the Actions tab.

1. `npm run build`
2. Upload/serve `dist/` with any static host (GitHub Pages, Netlify, Cloudflare Pages, nginx, etc.).
3. No SPA fallback is required; navigation uses in-page anchors.

Open Graph and Twitter image URLs currently point to `./og-image.jpg` so the site stays portable. Some social scrapers require absolute URLs — if you deploy to a fixed domain and want rich link previews, replace those two image URLs with the absolute `https://your-domain/.../og-image.jpg` path.

## Credits and licensing

Third-party artwork, logos, fonts and libraries are documented in [CREDITS.md](CREDITS.md). Portfolio text and original code/graphics belong to Amour Mohamed Islam.
