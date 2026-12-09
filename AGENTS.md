# AGENTS.md — portfolio_ml Project

## About This Project
`portfolio_ml` is a **static portfolio website** built with plain HTML, CSS, and JavaScript (no frameworks). It simulates a Windows 95 desktop environment featuring functional "apps": Notepad, Paint, Calculator, File Explorer, and an interactive Gradient Descent visualization. Built by Kien Pham for personal portfolio showcasing software engineering skills.

## Feature → File Map
Load only the folder for the feature you're changing.

| Feature | Folder | Notes |
|---|---|---|
| Entry / init order | `src/main.js`, `src/mount.js` | |
| Shared helpers | `src/shared/` | `utils.js`: `escapeHtml`, `isMobile`, `cssUrl`, `iconStyle`; `menubar.js`: menu markup for Notepad/Paint; `ascii.js`: FIGlet banners, `scrambleBanner`, `typewriter` |
| Global styles | `src/styles/` | `base.css` defines the `--xp-*` tokens; `win95/` (`tokens`, `windows`, `shell`) re-points them |
| Boot screen | `src/shell/boot-screen/` | Markup stays static in `index.html` so it shows before the modules load |
| Logon screen | `src/shell/logon-screen/` | |
| Taskbar, start menu, tray clock | `src/shell/taskbar/` | Start menu items are data arrays in `template.js` |
| Window manager, drag, resize, frame | `src/shell/window/` | `frame.js` builds every window's titlebar/controls/resize handle |
| Desktop icons + right-click menus | `src/shell/desktop/` | `desktop-icons.js` is the item store; `desktop-menus.js` holds the menu specs |
| Context-menu engine | `src/shell/context-menu/` | Target-agnostic; used by `desktop-menus.js` |
| About Me (hero) | `src/apps/about/` | Template + CSS only |
| Experience | `src/apps/experience/` | Renders `src/data/experience.js` |
| Contact form | `src/apps/contact/` | |
| Resume viewer | `src/apps/resume/` | Template + CSS only |
| Notepad | `src/apps/notepad/` | |
| Calculator | `src/apps/calculator/` | |
| File Explorer | `src/apps/explorer/` | `folders.js` (virtual FS), `picture-viewer.js`, `save-dialog.js`; one template builds all three Explorer windows |
| Paint | `src/apps/paint/` | See its `README.md` |
| Gradient Descent viz | `src/apps/gradient-descent/` | See its `README.md` |
| Terminal | `src/apps/terminal/` | `state.js` (state + constants), `screen.js` (DOM + print helpers), `blocks.js` (content blocks), `commands.js` (commands, dispatcher, tab completion), `index.js` (input, boot), `trss-demo.js` + `trss-engine.js` (TRSS pipeline demo) |
| Content | `src/data/` | `projects.js`, `project-details.js`, `experience.js`, `skills.js` |
| Mobile/tablet breakpoints | `src/styles/responsive.css` | Plus per-file `@media` blocks |

## Code Conventions
- **One feature per folder, files ≤ ~400 lines.** Split a growing file into more modules in the same folder.
- **Each feature exports `initX()`** from its `index.js`; add the import and call in `src/main.js`. Keep the call order: several features register document-level `Escape`/click listeners, and registration order decides which one handles the key first.
- **Window markup lives in the feature's `template.js`**, registered in `src/mount.js`. Templates must stay pure (no DOM access, no imports of feature modules): many feature modules query the DOM when they are evaluated, so `mount.js` must run first.
- **Shared mutable state lives in a `state.js` object `S`** (Paint, Gradient Descent, Terminal). ES module imports are read-only, so use `S.activeTool = 'brush'`, never a module-level `let` that another file needs to reassign.
- **No circular imports.** Dependencies flow `shared/data → shell → apps`. Explorer never imports Notepad/Paint; they import Explorer.
- **Windows talk through events, not globals.** The window manager dispatches `windowopened` / `windowclosed` on the window element.
- **Use `escapeHtml` from `src/shared/utils.js`** for any text interpolated into HTML; don't redefine it.
- **Set `--icon-url` with `iconStyle()` / `cssUrl()`.** They resolve the path to an absolute URL; a relative `url()` would resolve against whichever stylesheet reads the variable. Asset paths in JS are page-relative (`assets/icons/...`).
- **The Win95 look is a token swap.** `src/styles/win95/` redefines the `--xp-*` custom properties from `base.css` and is linked after every component; component CSS reads `var(--xp-*)`. Use those tokens in new chrome CSS, not hard-coded Luna hexes.
- **FIGlet is vendored in `vendor/figlet/` (figlet 1.13.0).** Browsers cannot resolve the bare `figlet` specifier and there is no bundler, so `index.html`'s import map points at the vendored copy — not `node_modules/`, which is not deployed. Only the 21 curated fonts are vendored; after `npm i figlet@<new>`, re-copy `dist/figlet.mjs` + its chunk and any new curated fonts from `importable-fonts/`.
- **`index.html` link order is the cascade order:** add a new stylesheet in the right spot.
- **Anchor-checked replaces only.** Assert the anchor exists before any `str.replace` (`old in s`) — an empty pattern inserts at every position. Check slice indices are ordered before slicing.
- **Comment sparingly:** only for a non-obvious why (a constraint, a coupling, a workaround), never to restate the code.
- The site must be served over HTTP (`npm run dev`). ES modules don't load from `file://`.

## Running Locally
1. `npm install` (if not already done)
2. `npm run dev`
3. Open browser to `http://localhost:8000`

**No Node.js? Use:** `python3 -m http.server 8000`

## Key Features
- Desktop window simulation with drag/resize/maximize/minimize/close/focus
- Notepad text editor (save to virtual filesystem)
- Paint app with drawing, undo/redo, filters, zoom
- Calculator
- File Explorer (My Computer / Documents / Pictures folders)
- Gradient Descent visualization with project showcase

## Environment Notes
- Pure static site — no backend or database
- Designed for WSL: localhost forwards to Windows, use your Windows browser
- Uses `live-server` (devDependency) for auto-reloading dev server

## Troubleshooting
| Symptom | Fix |
|---|---|
| Server won't start | Run `npm install` first |
| Port 8000 busy | Server picks a free port; check terminal output |
| Page doesn't reload | Check live-server is running in terminal |
| Browser can't connect | Ensure server is running (`npm run dev`) |

## Context
The user (Kien Pham) is a Computer Science student at CSULB building this portfolio to showcase ML/software engineering experience including data science internships (TRSS), facial recognition projects, and desktop app development.

---

## Agents
This project uses the global opencode workflow (`~/.config/opencode/AGENTS.md`): the default `lead` agent runs Explore → Plan → Implement → Verify → Review through subagents. No project-specific agents yet (add them to `.opencode/agents/`).

## Commands
- **Run:** `npm run dev` (http://localhost:8000)
- **Lint:** `npm run lint` (ESLint flat config in `eslint.config.mjs`; covers `src/` + `scripts/`, browser+node globals; `vendor/`, `mockups/`, worktrees ignored). Must pass clean before smoke. Enforced by a pre-commit hook (`scripts/git-hooks/pre-commit`, enabled via `git config core.hooksPath scripts/git-hooks` — one-time per clone) and by `.github/workflows/ci.yml` (lint + smoke on push/PR).
- **Test:** `npm run smoke` (headless Chromium: opens every window, drives Paint/Notepad/Calculator/Explorer/GD/Terminal, fails on any console error). Screenshots go to `scripts/.smoke-out/latest`. Add new checks as a suite in `scripts/smoke/suites/` and register it in `scripts/smoke/index.mjs`.
  - Visual regression: run `SMOKE_OUT=baseline npm run smoke` before a change, `npm run smoke` after it, then `node scripts/compare-shots.mjs`. The tray clock and GD canvas animation differ between runs; anything else is a real change. `SMOKE_ROOT=<dir>` runs the suite against another checkout (e.g. a `git worktree` of the previous commit) to build a comparable baseline.
  - If Chromium fails with `libnspr4.so` / `libnss3.so` missing, run `sudo npx playwright install-deps chromium` once.
  - Regression guards in smoke suites (don't delete): GD overview CTA (`gradient-descent.mjs`), context-menu Escape capture-phase (`context-menu.mjs`), terminal banner `white-space:pre` + no horizontal overflow + line-based card reveal (`terminal.mjs`), TRSS demo final frame above the fold after settle (`trss-demo.mjs`).
- **Verify:** `npm run lint && npm run smoke`, then load the page in a browser and exercise the changed app/window; check the browser console for errors. Bug fixes must add a regression check to the smoke suite (guards marked "Regression guard" in the suites exist for past bugs — never delete or weaken them). Animation/timing changes: screenshots alone don't catch phase drift — sample the live DOM per frame (sweep/beam position, element opacity) plus mid-run and final frames, and confirm the run reaches its end state with no residue.
