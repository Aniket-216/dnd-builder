# DnD Builder

A drag-and-drop page builder made with React, TypeScript and Vite. Pick blocks from a palette, place them on a snap-to-grid canvas, style them in a properties panel, and save the layout as JSON to load again later.

**Live demo:** _add your Vercel URL here after the first deploy (see [Deploying to Vercel](#deploying-to-vercel))._

## Contents

- [Overview](#overview)
- [Features](#features)
- [Getting started](#getting-started)
- [How it works](#how-it-works)
- [Performance](#performance)
- [Security](#security)
- [Edge cases](#edge-cases)
- [Deploying to Vercel](#deploying-to-vercel)
- [Testing](#testing)
- [Libraries](#libraries)
- [Known limitations](#known-limitations)

## Overview

DnD Builder lets anyone lay out a simple web page without writing code. You add text, images, buttons and containers, arrange them on a 12-column grid, and see the result live. Your work saves itself in the browser, can be exported to a JSON file, and can be imported again on any machine.

Two things shaped the code most:

- **Performance:** dragging must stay smooth with a thousand blocks on the board, and moving one block must not re-render the others.
- **Security:** every value a user types or imports is treated as untrusted, so pasted layouts or typed URLs can't inject scripts or styles.

| Area                | Choice                                                                       |
| ------------------- | ---------------------------------------------------------------------------- |
| UI                  | React 19 function components and hooks                                       |
| Language            | TypeScript (strict mode)                                                     |
| Build tool          | Vite                                                                         |
| State               | Zustand                                                                      |
| Drag and drop       | dnd-kit (palette and layers), plus a custom pointer-drag hook for the canvas |
| List virtualization | `@tanstack/react-virtual`                                                    |
| Styling             | Tailwind CSS v4 and shadcn/ui (Radix primitives), lucide icons               |
| Tests               | Vitest and React Testing Library                                             |
| Lint and format     | Biome                                                                        |

## Features

- **Palette:** text, image, button and container blocks. Drag one onto the canvas, or click it (or press Enter) to add it below the existing blocks.
- **Canvas:** a 12-column grid. Blocks move and resize by drag, snap to whole cells, and can't leave the canvas. The canvas scrolls by itself when you drag near its edge. On touch screens you long-press to drag, so a normal swipe still scrolls the page.
- **Selection:** click a block to select it, and click empty canvas or press Esc to deselect. The selected block gets an outline and a resize handle.
- **Properties panel:** edit content, colours, font size, alignment, link and image URLs, corner radius, position and size. Changes show on the canvas as you type.
- **Layers panel:** shows the stacking order (top of the list is in front). Reorder by dragging the handle or with the keyboard.
- **Undo and redo:** covers every change, including imports and clears. Fast typing in one field counts as a single step.
- **Save and load:** autosaves to the browser's localStorage, with a status badge in the toolbar. You can also export `layout.json` and import a file or pasted JSON.
- **Preview:** shows the page as a visitor would see it, at desktop, tablet or mobile width. Links work in preview, and on narrow screens blocks stack in reading order.
- **Keyboard shortcuts:**

  | Keys                              | Action                                           |
  | --------------------------------- | ------------------------------------------------ |
  | Arrow keys                        | Move the selected block one cell (Shift moves 4) |
  | Delete or Backspace               | Delete the selected block                        |
  | Ctrl/Cmd + D                      | Duplicate the selected block                     |
  | Ctrl/Cmd + Z                      | Undo                                             |
  | Ctrl/Cmd + Shift + Z, or Ctrl + Y | Redo                                             |
  | Esc                               | Deselect, or cancel a drag in progress           |

- **`+500` button:** adds 500 blocks, to try out performance at scale.

## Getting started

### Prerequisites

- **Node.js 20.19+ or 22.12+** (required by Vite). Check yours with `node -v`.
- **One package manager:** npm (comes with Node), [Bun](https://bun.sh), [Yarn](https://yarnpkg.com) or [pnpm](https://pnpm.io).

### Install and run

Clone the repository:

```bash
git clone https://github.com/Aniket-216/dnd-builder.git
```

```bash
cd dnd-builder
```

Then install the dependencies and start the dev server with the package manager you prefer.

**npm**

```bash
npm install
```

```bash
npm run dev
```

**Bun**

```bash
bun install
```

```bash
bun run dev
```

**Yarn**

```bash
yarn install
```

```bash
yarn dev
```

**pnpm**

```bash
pnpm install
```

```bash
pnpm dev
```

Open http://localhost:5173 in your browser. No environment variables or other configuration are needed.

The repository commits Bun's lockfile (`bun.lock`). The other package managers resolve versions from `package.json` and create their own lockfile on first install. If you switch to another manager for good, commit its lockfile and delete `bun.lock`, so there is only one source of truth for versions (Vercel also uses the lockfile to choose the installer).

### Scripts

Run any script with `npm run <script>`, `bun run <script>`, `yarn <script>` or `pnpm <script>`.

| Script       | What it does                                           |
| ------------ | ------------------------------------------------------ |
| `dev`        | Start the dev server with hot reload                   |
| `build`      | Type-check, then build for production into `dist/`     |
| `preview`    | Serve the production build locally (run `build` first) |
| `test`       | Run the test suite once                                |
| `test:watch` | Run the tests in watch mode                            |
| `lint`       | Lint with Biome                                        |
| `lint:fix`   | Lint, format and sort imports, writing the fixes       |
| `format`     | Format the code with Biome                             |
| `check`      | Run every Biome check without changing files           |

## How it works

### The big picture

The whole layout lives in one place: a Zustand store. Every part of the screen reads from that store, and every change goes back through it. Nothing keeps a private copy of the layout.

```mermaid
flowchart LR
  subgraph UI[Components]
    P[Palette]
    C[Canvas]
    PP[Properties panel]
    L[Layers panel]
    T[Toolbar]
    PV[Preview]
  end
  S[(Zustand store<br/>layout, selection, history)]
  V{{Validate and sanitize}}
  LS[(localStorage)]
  F[/layout.json/]

  P -- add block --> S
  C -- move, resize, select --> S
  PP -- edit props --> S
  L -- reorder --> S
  T -- undo, redo, clear --> S
  S -- render --> C & PP & L & PV
  S -- autosave --> LS
  S -- export --> F
  F -- import --> V --> S
  LS -- restore on load --> V
```

### The layout model

A layout is a list of blocks. Each block has:

- an `id` and a `type` (`text`, `image`, `button` or `container`);
- a position and size in grid cells: `x` (column), `y` (row), `w` (width in columns) and `h` (height in rows);
- `props` for its content and style, such as text, colour, font size or URL.

In the store, blocks are kept in a `Map` by id, with a separate `order` array for the stacking order. When one block changes, only that block's object is replaced; every other block keeps the same object. This is what lets each block on screen re-render only when its own data changes.

### Block types come from one registry

`src/blocks/definitions.ts` describes every block type in one place: its label, default size, default props, the validation rule for each prop, and the fields the properties panel shows. The palette, the properties panel, validation and imports all read from it, so adding a new block type means one registry entry and one rendering case.

### What happens when you…

**Add a block from the palette.** Dragging a palette card uses dnd-kit. On drop over the canvas, the drop point is converted from pixels to grid cells and the store's `addBlock` action creates the block with the type's defaults. Clicking a card does the same, placing the block below everything else.

**Move or resize a block.** The canvas listens for pointer presses once, for all blocks (`useGridDrag`). While you drag:

1. a short move (or a long-press on touch) starts the drag and selects the block;
2. on every animation frame, the pointer offset is converted to whole grid cells and limited to the canvas;
3. the snapped offset is written straight to the block's CSS `transform` (or its width and height when resizing). React is not involved, so nothing re-renders;
4. on release, the store receives one `moveBlockBy` or `setGeometry` action, and only that block re-renders in its new cell.

**Edit a property.** Each field in the properties panel calls `updateProps`. The store merges the change, validates the result against the block's schema, and ignores it if it's invalid. URL fields are checked before they're even sent: unsafe URLs show an inline error and are never saved.

**Undo and redo.** Before each change, the store keeps the previous layout on a history stack (up to 100 steps). This is cheap, because unchanged blocks are shared between versions rather than copied. Edits to the same field within 0.8 seconds merge into one step.

**Save and reload.** A small hook subscribes to the store and saves the layout to localStorage 0.4 seconds after the last change. On startup, the saved layout is read, validated like an import, and loaded before the first render.

**Import and export.** Export rebuilds a clean JSON file from the store's data. Import reads a file or pasted text, checks its size and shape, rebuilds each block from known fields only, skips invalid blocks with a message, and replaces the layout as one undoable step.

**Preview.** Preview renders the same blocks with the same content component, but links become real links. A CSS container query switches to a single stacked column when the page is narrower than 560 px.

### Project structure

```
src/
├── App.tsx                 App shell: UI state only (mode, preview width, import dialog)
├── main.tsx                Restores the saved layout, then renders the app
├── blocks/definitions.ts   Block registry: defaults, validation, panel fields per type
├── components/
│   ├── Workspace.tsx       Editor layout and the dnd-kit context for palette drops
│   ├── Canvas.tsx          Grid, delegated pointer/click/key events, drop target
│   ├── Block.tsx           One canvas block (memoised, reads only its own data)
│   ├── BlockContent.tsx    Draws a block's content (used by editor and preview)
│   ├── Palette.tsx  LayersPanel.tsx  PropertiesPanel.tsx  Toolbar.tsx
│   ├── Preview.tsx  ImportDialog.tsx  SaveIndicator.tsx  PanelHeading.tsx
│   ├── fields/             Reusable form fields (text, number, URL, colour, select)
│   └── ui/                 shadcn/ui components (button, dialog, select, tabs, tooltip…)
├── config/limits.ts        Grid size and every input and import limit
├── dnd/                    Drag types and the pixel-to-cell maths
├── lib/utils.ts            `cn()` helper: clsx plus tailwind-merge
├── index.css               The only stylesheet: Tailwind, theme tokens, grid utilities
├── hooks/
│   ├── useBuilder.ts       Small selector hooks over the store
│   ├── useGridDrag.ts      Move and resize for canvas blocks
│   ├── useAutosave.ts  useKeyboardShortcuts.ts
├── state/
│   ├── builderStore.ts     Zustand store: layout, selection, history, actions
│   ├── layoutOps.ts        Pure layout operations
│   ├── toastStore.ts       `notify()` wrapper over sonner toasts
│   ├── bootstrap.ts
├── types/block.ts          Block, layout and file types
└── utils/                  sanitize, validate, serialize, storage, helpers
```

Business logic (`state/`, `utils/`, `blocks/`) contains no React code, and components only render data and call actions. That keeps the logic easy to test on its own.

## Performance

The goal: moving one block must not re-render the board, and the editor must stay smooth with many blocks.

- **Shared, normalized state.** Updates replace only the changed block object; every other block and the `order` array keep their references.
- **Narrow subscriptions.** Each block subscribes to its own data and to whether it is selected. The canvas subscribes only to the block order and its height. Editing one block re-renders one block, and changing the selection re-renders the two blocks involved.
- **No React work while dragging.** dnd-kit's `useDraggable` re-renders every draggable when a drag starts and ends, so canvas blocks use `useGridDrag` instead (see [How it works](#what-happens-when-you)). dnd-kit is still used where it fits well: the palette (4 draggables) and the layers list.
- **Memoization.** Components are wrapped in `React.memo`, handlers come from a stable actions object or `useCallback`, and styles and derived lists use `useMemo`. List keys are stable block ids.
- **Virtualization.** The layers list renders only the visible rows. With 1,000 blocks, about 20 rows are mounted.
- **Autosave outside React.** Saving never re-renders the editor; only the status badge updates.
- **Smaller first load.** The import dialog and preview are lazy-loaded, and vendor code is split into `react`, `ui` (Radix, sonner, lucide) and `dnd` chunks, so the app's own chunk is about 87 kB.
- **Static class strings.** Block class names are built once at module level and drag state is a `data-dragging` attribute set directly on the element, so rendering a block does no class-string work.

### Profiling notes

Measured with Playwright in headless Chromium against the production build. Long tasks were captured with a `PerformanceObserver` and frame times with `requestAnimationFrame`. Render counts came from a temporary counter in the block component.

| With 1,000 blocks                     | First version (dnd-kit per block) | Current (`useGridDrag`)        |
| ------------------------------------- | --------------------------------- | ------------------------------ |
| Block renders at drag start           | every block (about 3 each)        | 1 (the block becomes selected) |
| Block renders per pointer move        | 1                                 | **0**                          |
| Block renders on drop                 | every block (about 2 each)        | 1                              |
| Long tasks at drag start              | 74 ms                             | none                           |
| Frame time while dragging             | median 16.7 ms                    | median 16.7 ms, p95 16.8 ms    |
| Long tasks on drop and property edits | none                              | none                           |

Adding 500 blocks at once is the one path that got slower with the move from CSS Modules to Tailwind: a Chrome trace showed scripting going from about 36 to 98 ms and style recalculation from about 24 to 57 ms, because each element carries more utility classes. Dragging, selecting and editing are unchanged (no long tasks, 16.7 ms frames). To try it yourself: build and preview the app, click `+500` twice, and record a drag in the browser's Performance panel or the React DevTools Profiler.

## Security

All user input and imported data is treated as untrusted.

- **No HTML injection.** Text is rendered only as React text nodes, which React escapes. `dangerouslySetInnerHTML` is not used anywhere. Text is also stripped of control and bidi-override characters and capped in length.
- **Validated imports.** Files, pasted JSON and saved data all go through `utils/validate.ts`:
  - a 2 MB size limit and a 5,000-block limit;
  - safe JSON parsing (errors become a message, not a crash);
  - a check of the file's shape and version;
  - each block rebuilt from known fields only, so unknown keys and `__proto__` tricks never reach the app.

  A wrong file shape rejects the whole import. A single bad block (unknown type, invalid or duplicate id, unsafe URL, invalid colour) is skipped, and the user sees which ones and why. Positions outside the canvas are pulled back onto it.
- **Guarded property fields.**
  - URLs must be absolute `http:` or `https:`. `javascript:`, `data:`, `vbscript:`, relative and protocol-relative URLs, embedded credentials and whitespace or control-character tricks are refused.
  - Colours must be `#rrggbb` (or `transparent`), so a style value can't carry `url()`, `expression()` or extra CSS.
  - Numbers are clamped to a range, and dropdown values must come from a fixed list.
- **One gate for every change.** The store re-validates every property update, whatever its source, and renderers check URLs again before using them.
- **Safe links and images.** Preview links open with `rel="noopener noreferrer nofollow"`, editor links never navigate, and images load with `referrerPolicy="no-referrer"`.
- **Safe export.** The exported file is rebuilt from known layout fields and re-sanitized, so it holds only layout data.
- **Content Security Policy.** Production builds include a CSP that allows only same-origin scripts, with no inline scripts. Styles allow `'unsafe-inline'` as well, because Radix (scroll lock in dialogs) and sonner inject small `<style>` tags at runtime; user-supplied values never reach a style attribute without passing the colour and number validators above. On Vercel, `vercel.json` adds headers that block the app from being framed by other sites (clickjacking), plus `nosniff`, `no-referrer` and a restrictive permissions policy.
- **No secrets.** The app has no keys, tokens or environment variables, logs nothing, ignores `.env*` files in git, and ships without source maps.

## Edge cases

| Case                        | Behaviour                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------- |
| Empty canvas                | Shows instructions. Export and Clear are disabled.                                                        |
| Deleting a block            | Del key or the panel's delete button. Undo brings it back.                                                |
| Invalid or malformed import | Inline error in the dialog; the current layout is kept. Bad blocks are skipped with a notice.             |
| Block dragged out of bounds | The drag stops at the edge and the drop lands on the canvas. Typed or imported positions are clamped too. |
| Rapid drags                 | No store updates during a drag, one per drop. Esc or switching windows cancels a drag.                    |
| Reload                      | The layout is restored before the first render. Corrupt saved data is ignored with a notice.              |
| Storage full or disabled    | The save badge shows an error and suggests exporting.                                                     |
| Image that fails to load    | A placeholder replaces the broken image.                                                                  |

## Deploying to Vercel

This is a static single-page app, so Vercel builds it with its standard Vite setup. `vercel.json` sets the framework and the security and caching headers; nothing else needs configuring.

### Option 1: Vercel dashboard (recommended)

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected settings:

   | Setting               | Value                                                                                           |
   | --------------------- | ----------------------------------------------------------------------------------------------- |
   | Framework preset      | Vite                                                                                            |
   | Root directory        | `./`                                                                                            |
   | Build command         | detected (`bun run build` with `bun.lock`, `npm run build` with `package-lock.json`, and so on) |
   | Output directory      | `dist`                                                                                          |
   | Environment variables | none                                                                                            |

4. Click **Deploy**. When it finishes, copy the production URL into the **Live demo** line at the top of this README.

After that, every push to `main` deploys to production, and every pull request gets its own preview URL.

### Option 2: Vercel CLI

Install the CLI and sign in:

```bash
npm install -g vercel
```

```bash
vercel login
```

Then, from the project folder, create a preview deployment:

```bash
vercel
```

Deploy to production:

```bash
vercel --prod
```

### Notes for Vercel

- **Package manager:** Vercel chooses the installer from the committed lockfile, which is `bun.lock` here. If you switch package managers, commit only the new lockfile.
- **Node.js version:** set the project to Node 22 under **Settings → Build and Deployment** if it isn't already, to meet Vite's requirement.
- **Saved layouts:** they live in each visitor's own browser (localStorage), so nothing is stored on Vercel and no database is needed.
- **Check before deploying:** run `build` and then `preview` locally. That serves exactly what Vercel will deploy, with the Content Security Policy active.

## Testing

The `test` script runs 64 tests covering:

- the sanitizers, including URL-scheme bypass attempts and CSS injection;
- import validation: prototype pollution, unsafe props, clamping, duplicate ids;
- export and re-import round trips;
- the store: shared block references, clamping, undo, redo and step merging;
- the pixel-to-grid maths;
- user flows: adding blocks, live editing, safe rendering of HTML-looking text, URL rejection, keyboard delete and undo, valid and invalid imports, and autosave.

## Libraries

| Library                                                    | Why it's used                                                                                                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `zustand`                                                  | A tiny store with selector subscriptions, which per-block re-render isolation needs. It also works outside React (autosave, keyboard shortcuts) without providers. |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Accessible drag and drop for the palette and the sortable layers list: pointer, touch and keyboard support, with screen reader announcements.                      |
| `@tanstack/react-virtual`                                  | Headless list virtualization for the layers panel.                                                                                                                 |
| `tailwindcss`, `@tailwindcss/vite`, `tw-animate-css`       | Utility-first styling, compiled at build time. Theme colours and radii are CSS variables in `src/index.css`.                                                       |
| shadcn/ui (`radix-ui`)                                     | Accessible dialog, select, tabs, tooltip, toggle group and checkbox, copied into `src/components/ui` so they can be edited.                                        |
| `class-variance-authority`, `clsx`, `tailwind-merge`       | Component variants and conflict-free class merging (`cn()`).                                                                                                       |
| `lucide-react`                                             | Tree-shaken SVG icons.                                                                                                                                             |
| `sonner`                                                   | Toast notifications, including the undo action after clearing the canvas.                                                                                          |
| Vitest, Testing Library, jsdom                             | Unit and component tests.                                                                                                                                          |
| Biome                                                      | Linting, formatting and import sorting in one fast tool.                                                                                                           |

There are no `.css` files besides `src/index.css`; every component is styled with Tailwind classes. To add another shadcn/ui component, run `bunx shadcn@latest add <name>`.

## Known limitations

- On narrow screens the preview stacks every block as its own row, containers included. Blocks that sit on top of a container appear after it rather than inside it.
- Blocks resize from one corner handle, or from the size fields in the properties panel.
