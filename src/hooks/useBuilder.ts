import { useShallow } from 'zustand/react/shallow'
import { useBuilderStore } from '../state/builderStore'
import { canvasRows } from '../utils/helpers'

/**
 * Narrow, typed subscriptions to the builder store. Each hook selects the
 * smallest slice a component needs, so components re-render only when that
 * slice changes. Prefer these over reading the whole store.
 */

/** Stable action functions. Never causes a re-render. */
export const useBuilderActions = () => useBuilderStore((s) => s.actions)

export const useBlock = (id: string) => useBuilderStore((s) => s.doc.blocks.get(id))

export const useIsSelected = (id: string) => useBuilderStore((s) => s.selectedId === id)

/** Block ids in stacking order. Same array reference until blocks are added, removed or reordered. */
export const useBlockOrder = () => useBuilderStore((s) => s.doc.order)

export const useBlockCount = () => useBuilderStore((s) => s.doc.order.length)

export const useSelectedBlock = () =>
  useBuilderStore((s) => (s.selectedId === null ? undefined : s.doc.blocks.get(s.selectedId)))

export const useCanvasRows = () => useBuilderStore((s) => canvasRows(s.doc))

/** The whole document. Only for views that render every block at once (preview). */
export const useLayoutDoc = () => useBuilderStore((s) => s.doc)

export const useHistoryAvailability = () =>
  useBuilderStore(useShallow((s) => ({ canUndo: s.past.length > 0, canRedo: s.future.length > 0 })))

/** Reads state inside event handlers without subscribing the component. */
export const getBuilderState = () => useBuilderStore.getState()
