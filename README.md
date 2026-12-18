# DnD Builder

A drag-and-drop page builder in React 19, TypeScript and Vite. Add blocks from a palette, drag them around a snap-to-grid canvas, edit them in a properties panel, and save or load the layout as JSON.

Performance and security were the main focus. The [Performance](#performance) and [Security](#security) sections explain the decisions.

## Getting started

You need Node.js 20.19+ or 22.12+. [Bun](https://bun.sh) is the package manager used here, but npm works the same way.

```bash
bun install
```

```bash
bun run dev
```

Then open http://localhost:5173. With npm, run `npm install` and then `npm run dev`. No configuration or environment variables are needed.

| Script                | What it does                                          |
| --------------------- | ----------------------------------------------------- |
| `dev`                 | Start the dev server                                  |
| `build`               | Type-check and build for production into `dist/`      |
| `preview`             | Serve the production build locally                    |
| `test` / `test:watch` | Run the Vitest suite once / in watch mode             |
| `lint`                | Lint with Biome                                       |
| `lint:fix`            | Lint, format and sort imports, writing fixes          |
| `format`              | Format with Biome                                     |
| `check`               | Every Biome check (lint, format, imports), no changes |

## Features

- **Palette:** text, image, button and container blocks. Drag one onto the canvas, or click it (or press Enter) to add it below the existing blocks.
- **Canvas:** a 12-column grid. Blocks move and resize by drag, snap to whole cells, and can't leave the canvas. The canvas scrolls by itself when you drag near its edge. On touch screens you long-press to drag, so a normal swipe still scrolls.
- **Selection:** click a block to select it, and click empty canvas or press Esc to deselect. The selected block gets an outline and a resize handle.
- **Properties panel:** content, colours, font size, alignment, link and image URLs, corner radius, plus position and size. Changes show on the canvas as you type.
- **Layers panel:** the stacking order, drag-sortable by mouse or keyboard, with a virtualized list.
- **Undo and redo:** covers every change, including imports and clears. Fast typing in one field counts as a single step.
- **Save and load:** autosaves to localStorage (with a status badge), and the toolbar can export `layout.json` and import a file or pasted JSON.
- **Preview:** shows the layout as a visitor would see it, at desktop, tablet or mobile width. Links work in preview, and on narrow screens blocks stack in reading order.
- **Keyboard:**
  - Arrow keys move the selected block (Shift moves 4 cells).
  - Del deletes it and Ctrl/Cmd+D duplicates it.
  - Ctrl/Cmd+Z undoes, and Ctrl/Cmd+Shift+Z or Ctrl+Y redoes.
- **`+500` button:** adds 500 blocks to test performance at scale.

## Project structure

```
src/
├── App.tsx                 App shell: UI state only (mode, preview width, import dialog)
├── main.tsx                Restores the saved layout, then renders
├── blocks/definitions.ts   Block registry: defaults, validation schema, panel fields per type
├── components/
│   ├── Workspace.tsx       Editor layout + dnd-kit context for palette drops
│   ├── Canvas.tsx          Grid, delegated pointer/click/key events, drop target
│   ├── Block.tsx           One canvas block (memoised, subscribes to its own data)
│   ├── BlockContent.tsx    Renders a block's content (editor and preview)
│   ├── Palette.tsx  LayersPanel.tsx  PropertiesPanel.tsx  Toolbar.tsx
│   ├── Preview.tsx  ImportDialog.tsx  Toaster.tsx  SaveIndicator.tsx
│   └── fields/             Reusable form fields (text, number, URL, colour, select)
├── config/limits.ts        Grid size and every input/import limit in one place
├── dnd/                    Drag types and the pure pixel-to-cell maths
├── hooks/
│   ├── useBuilder.ts       Narrow selector hooks over the store
│   ├── useGridDrag.ts      Move/resize drag for canvas blocks
│   ├── useAutosave.ts  useKeyboardShortcuts.ts
├── state/
│   ├── builderStore.ts     Zustand store: layout, selection, history, actions
│   ├── layoutOps.ts        Pure layout operations (structural sharing)
│   ├── toastStore.ts  bootstrap.ts
├── types/block.ts          Block, layout and file types
└── utils/                  sanitize, validate, serialize, storage, helpers
```

**Data flow:** the layout document in the Zustand store is the single source of truth. The canvas, preview, layers list, export and autosave all derive from it, and none of them hold their own copy. Business logic (`state/`, `utils/`, `blocks/`) has no React in it, and components only render and dispatch actions.

The block registry (`blocks/definitions.ts`) drives the palette, the properties panel, validation and defaults. Adding a block type means one registry entry and one renderer case.

## Performance

Goal: moving one block must not re-render the board, and the editor must stay smooth with many blocks.

- **Normalized state with structural sharing.** Blocks live in a `Map` keyed by id, plus an `order` array. An update replaces only the changed block object; every other block, and the `order` array, keep their references.
- **Narrow subscriptions.** Each `CanvasBlock` subscribes to its own block and to a boolean "am I selected". The canvas subscribes only to `order` and the row count. Changing one block re-renders one block, and changing the selection re-renders the two blocks involved.
- **No React work while dragging.** dnd-kit's `useDraggable` subscribes every draggable to a shared context, so starting or ending a drag re-renders every block on the board. `useGridDrag` replaces it for canvas blocks:
  - one delegated `pointerdown` listener on the grid, so blocks carry no handlers;
  - a `requestAnimationFrame` loop that writes the snapped `transform` (or the new size) straight to the dragged element;
  - a single store update on drop.

  dnd-kit is still used where it fits well: dragging from the palette (4 draggables) and sorting layers.
- **Memoization.** Every component is `React.memo`. Content is a separate memoized `BlockContent`. Handlers come from a stable `actions` object or `useCallback`, and styles and derived lists use `useMemo`. Keys are stable block ids.
- **Cheap derived data.** The canvas height (lowest block) is memoized per document in a `WeakMap`.
- **Virtualization.** The layers list renders only the visible rows (`@tanstack/react-virtual`). With 1,000 blocks, about 20 rows are mounted.
- **Debounced autosave.** It subscribes outside React, so saving never re-renders the editor. Only the status badge re-renders, and only when the status changes.

### Profiling notes

Measured with Playwright in headless Chromium on the production build (`vite preview`). Long tasks were captured with a `PerformanceObserver` and frame times with `requestAnimationFrame`. Render counts came from a temporary counter in `CanvasBlock` in dev; the dev numbers below are halved, because StrictMode renders twice.

| With 1,000 blocks                     | dnd-kit `useDraggable` per block (first version) | `useGridDrag` (current)        |
| ------------------------------------- | ------------------------------------------------ | ------------------------------ |
| Block renders at drag start           | every block (about 3 per block)                  | 1 (the block becomes selected) |
| Block renders per pointer move        | 1                                                | **0**                          |
| Block renders on drop                 | every block (about 2 per block)                  | 1                              |
| Long tasks at drag start              | 74 ms                                            | none                           |
| Frame time while dragging             | median 16.7 ms                                   | median 16.7 ms, p95 16.8 ms    |
| Long tasks on drop and property edits | none                                             | none                           |

Adding 500 blocks at once takes about 130 ms. To reproduce, run `bun run build && bun run preview`, click `+500` twice, and record a drag in the browser's Performance panel or the React DevTools Profiler.

## Security

All user input and imported data is treated as untrusted.

- **No HTML injection.** User text is rendered only as React text nodes, which React escapes. `dangerouslySetInnerHTML` is not used anywhere. Text is also cleaned of control and bidi-override characters and capped in length.
- **Imports are validated** (`utils/validate.ts`), whether they come from a file, a paste or localStorage. The checks are:
  - a size cap (2 MB) and a block-count cap;
  - `JSON.parse` inside a try/catch;
  - a check of the file's shape and version;
  - each block is rebuilt from whitelisted fields only. Unknown keys are dropped, so `__proto__` and similar tricks never reach the state.

  A wrong file shape rejects the whole import. A single bad block (unknown type, invalid or duplicate id, unsafe URL, invalid colour) is skipped, and the user sees which blocks were skipped and why. Out-of-bounds positions are clamped onto the canvas.
- **Properties are guarded against injection.**
  - URLs must be absolute `http:` or `https:`. `javascript:`, `data:`, `vbscript:`, relative and protocol-relative URLs, embedded credentials and whitespace or control-character tricks are all refused.
  - Colours must be `#rrggbb` (or `transparent`), so a style value can't carry `url()`, `expression()` or extra declarations.
  - Numbers are clamped, and options must come from a fixed list.
- **The store is the single gate.** Every property update is re-validated against the block's schema before it's applied, whatever its source. Renderers check URLs again (defence in depth).
- **Safe links and images.** Links in preview open with `rel="noopener noreferrer nofollow"`, and editor links never navigate. Images load with `referrerPolicy="no-referrer"`.
- **Safe export.** The exported file is rebuilt from whitelisted layout fields and re-sanitized, so it holds only layout data and nothing executable.
- **Content Security Policy** for production builds (a `vite.config.ts` plugin). Scripts and styles are same-origin only, with no inline script, no `object`/`base`/`form` targets, and a `no-referrer` policy. It's limited to builds because the dev server needs inline scripts for hot reload.
- **No secrets and no logging.** There are no keys, tokens or environment variables. Nothing is logged, `.env*` files are git-ignored, and builds ship without source maps.

## Edge cases

| Case                        | Behaviour                                                                                                                        |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Empty canvas                | Empty state with instructions. Export and Clear are disabled.                                                                    |
| Deleting a block            | Del key or panel button. Selection clears, and Undo restores it.                                                                 |
| Invalid or malformed import | Inline error in the dialog, and the current layout is kept. Bad blocks are skipped with a notice.                                |
| Block dragged out of bounds | The live preview stops at the edge, and the drop is clamped onto the canvas. Same for typed or imported positions.               |
| Rapid drags                 | No store updates during a drag, and one per drop. A new drag can't start until the current one ends. Esc or window blur cancels. |
| Reload                      | The layout is restored before the first render (no flash). Corrupt saved data is ignored with a notice.                          |
| Storage full or disabled    | The save badge shows an error and suggests exporting.                                                                            |
| Image that fails to load    | Placeholder shown instead of a broken image.                                                                                     |

## Libraries

| Library                                                    | Why                                                                                                                                                     |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zustand`                                                  | Tiny store with selector subscriptions, needed for per-block re-render isolation. Works outside React (autosave, keyboard shortcuts) without providers. |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Accessible drag and drop for the palette and the sortable layers list (pointer, touch and keyboard sensors, screen reader announcements).               |
| `@tanstack/react-virtual`                                  | Headless list virtualization for the layers panel.                                                                                                      |
| Vitest, Testing Library, jsdom                             | Unit and component tests.                                                                                                                               |
| Biome                                                      | Linting, formatting and import sorting in one fast tool.                                                                                                |

Styling is plain CSS Modules with CSS custom properties, so there is no UI library.

## Tests

`bun run test` runs 64 tests covering:

- the sanitizers (including URL-scheme bypass attempts and CSS injection);
- import validation (prototype pollution, unsafe props, clamping, duplicates);
- export round-trips;
- the store (structural sharing, clamping, undo, redo and coalescing);
- the grid maths;
- component flows (adding blocks, live editing, XSS-safe rendering, URL rejection, keyboard delete and undo, valid and invalid imports, autosave).

## Known limitations

- On narrow screens the preview stacks every block, including containers, as its own row. Blocks layered over a container appear after it rather than inside it.
- Resizing is done from one corner handle (or the panel's size fields).
