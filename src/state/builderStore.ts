import { create } from 'zustand'
import { createBlock } from '../blocks/definitions'
import { HISTORY_COALESCE_MS, HISTORY_LIMIT } from '../config/limits'
import type { Block, BlockType, Geometry, LayoutDoc } from '../types/block'
import { bottomRow, createId } from '../utils/helpers'
import * as ops from './layoutOps'

/**
 * The builder store (Zustand). `doc` is the single source of truth for the
 * layout; the canvas, preview, layers list and export all derive from it.
 *
 * Components subscribe with narrow selectors (one block, the order array, a
 * boolean), and every update keeps untouched block objects by reference, so a
 * change re-renders only the components whose slice changed.
 *
 * Actions live under `actions`, which never changes, so components that only
 * dispatch never re-render because of state updates.
 */

export interface BuilderState {
  doc: LayoutDoc
  selectedId: string | null
  /** Undo stack of previous documents (cheap: blocks are shared by reference). */
  past: LayoutDoc[]
  future: LayoutDoc[]
  lastEdit: { key: string; at: number } | null
}

export interface BuilderActions {
  /** Adds a block at a grid cell, or below everything else. Returns its id. */
  addBlock: (type: BlockType, at?: Pick<Geometry, 'x' | 'y'>) => string
  addBlocks: (blocks: readonly Block[]) => void
  setGeometry: (id: string, patch: Partial<Geometry>) => void
  moveBlockBy: (id: string, dx: number, dy: number) => void
  updateProps: (id: string, patch: Readonly<Record<string, unknown>>) => void
  removeBlock: (id: string) => void
  duplicateBlock: (id: string) => void
  reorderBlock: (id: string, toIndex: number) => void
  bringToFront: (id: string) => void
  sendToBack: (id: string) => void
  select: (id: string | null) => void
  /** Replaces the layout as an undoable step (import). */
  loadDoc: (doc: LayoutDoc) => void
  /** Replaces the layout with no undo history (startup restore). */
  hydrate: (doc: LayoutDoc) => void
  clear: () => void
  undo: () => void
  redo: () => void
}

export type BuilderStore = BuilderState & { actions: BuilderActions }

export const initialBuilderState: BuilderState = {
  doc: ops.emptyDoc,
  selectedId: null,
  past: [],
  future: [],
  lastEdit: null,
}

/**
 * Applies a new document and records the old one for undo. Rapid edits to the
 * same field (typing, dragging a colour picker) share one undo step.
 */
function commit(
  state: BuilderState,
  doc: LayoutDoc,
  coalesceKey?: string,
): Partial<BuilderState> | BuilderState {
  if (doc === state.doc) return state
  const now = Date.now()
  const coalesce =
    coalesceKey !== undefined &&
    state.lastEdit?.key === coalesceKey &&
    now - state.lastEdit.at < HISTORY_COALESCE_MS
  return {
    doc,
    past: coalesce ? state.past : [...state.past, state.doc].slice(-HISTORY_LIMIT),
    future: [],
    lastEdit: coalesceKey === undefined ? null : { key: coalesceKey, at: now },
  }
}

function keepSelection(doc: LayoutDoc, selectedId: string | null): string | null {
  return selectedId !== null && doc.blocks.has(selectedId) ? selectedId : null
}

export const useBuilderStore = create<BuilderStore>()((set, get) => ({
  ...initialBuilderState,
  actions: {
    addBlock: (type, at) => {
      const id = createId()
      set((s) => {
        const block = createBlock(type, id, at ?? { x: 0, y: bottomRow(s.doc) })
        return { ...commit(s, ops.addBlocks(s.doc, [block])), selectedId: id }
      })
      return id
    },
    addBlocks: (blocks) => set((s) => commit(s, ops.addBlocks(s.doc, blocks))),
    setGeometry: (id, patch) =>
      set((s) => commit(s, ops.setGeometry(s.doc, id, patch), `${id}:geometry`)),
    moveBlockBy: (id, dx, dy) => {
      const block = get().doc.blocks.get(id)
      if (!block || (dx === 0 && dy === 0)) return
      set((s) => commit(s, ops.setGeometry(s.doc, id, { x: block.x + dx, y: block.y + dy })))
    },
    updateProps: (id, patch) =>
      set((s) =>
        commit(s, ops.updateProps(s.doc, id, patch), `${id}:${Object.keys(patch).join(',')}`),
      ),
    removeBlock: (id) =>
      set((s) => {
        const doc = ops.removeBlock(s.doc, id)
        return { ...commit(s, doc), selectedId: keepSelection(doc, s.selectedId) }
      }),
    duplicateBlock: (id) => {
      const newId = createId()
      set((s) => {
        const doc = ops.duplicateBlock(s.doc, id, newId)
        return doc === s.doc ? s : { ...commit(s, doc), selectedId: newId }
      })
    },
    reorderBlock: (id, toIndex) => set((s) => commit(s, ops.reorderBlock(s.doc, id, toIndex))),
    bringToFront: (id) =>
      set((s) => commit(s, ops.reorderBlock(s.doc, id, s.doc.order.length - 1))),
    sendToBack: (id) => set((s) => commit(s, ops.reorderBlock(s.doc, id, 0))),
    select: (id) =>
      set((s) => {
        const selectedId = id !== null && s.doc.blocks.has(id) ? id : null
        return selectedId === s.selectedId ? s : { selectedId }
      }),
    loadDoc: (doc) => set((s) => ({ ...commit(s, doc), selectedId: null })),
    hydrate: (doc) => set({ ...initialBuilderState, doc }),
    clear: () =>
      set((s) => (s.doc.order.length === 0 ? s : { ...commit(s, ops.emptyDoc), selectedId: null })),
    undo: () =>
      set((s) => {
        const previous = s.past.at(-1)
        if (!previous) return s
        return {
          doc: previous,
          past: s.past.slice(0, -1),
          future: [s.doc, ...s.future],
          lastEdit: null,
          selectedId: keepSelection(previous, s.selectedId),
        }
      }),
    redo: () =>
      set((s) => {
        const [next, ...future] = s.future
        if (!next) return s
        return {
          doc: next,
          past: [...s.past, s.doc],
          future,
          lastEdit: null,
          selectedId: keepSelection(next, s.selectedId),
        }
      }),
  },
}))
