import { sanitizeProps } from '../blocks/definitions'
import type { Block, Geometry, LayoutDoc } from '../types/block'
import { clampGeometry, moveItem, sameGeometry } from '../utils/helpers'

/**
 * Pure operations on the layout document. Each returns the same `doc` object
 * when nothing changed (so no re-render or undo step happens) and otherwise a
 * new doc that shares every untouched block object with the old one. That
 * structural sharing is what lets each block component re-render only when its
 * own block changes.
 */

export const emptyDoc: LayoutDoc = { blocks: new Map(), order: [] }

function replaceBlock(doc: LayoutDoc, block: Block): LayoutDoc {
  const blocks = new Map(doc.blocks)
  blocks.set(block.id, block)
  return { blocks, order: doc.order }
}

export function addBlocks(doc: LayoutDoc, added: readonly Block[]): LayoutDoc {
  if (added.length === 0) return doc
  const blocks = new Map(doc.blocks)
  const order = doc.order.slice()
  for (const block of added) {
    if (blocks.has(block.id)) continue
    blocks.set(block.id, { ...block, ...clampGeometry(block) })
    order.push(block.id)
  }
  return { blocks, order }
}

export function setGeometry(doc: LayoutDoc, id: string, patch: Partial<Geometry>): LayoutDoc {
  const block = doc.blocks.get(id)
  if (!block) return doc
  const next = clampGeometry({ x: block.x, y: block.y, w: block.w, h: block.h, ...patch })
  if (sameGeometry(block, next)) return doc
  return replaceBlock(doc, { ...block, ...next })
}

/** Merges a props patch and re-validates the result. Invalid patches are ignored. */
export function updateProps(
  doc: LayoutDoc,
  id: string,
  patch: Readonly<Record<string, unknown>>,
): LayoutDoc {
  const block = doc.blocks.get(id)
  if (!block) return doc
  const props = sanitizeProps(block.type, { ...block.props, ...patch })
  if (!props) return doc
  const current = block.props as unknown as Record<string, unknown>
  const next = props as unknown as Record<string, unknown>
  if (Object.keys(next).every((key) => Object.is(current[key], next[key]))) return doc
  return replaceBlock(doc, { ...block, props } as Block)
}

export function removeBlock(doc: LayoutDoc, id: string): LayoutDoc {
  if (!doc.blocks.has(id)) return doc
  const blocks = new Map(doc.blocks)
  blocks.delete(id)
  return { blocks, order: doc.order.filter((other) => other !== id) }
}

/** Copies a block one cell down and right, directly above the original. */
export function duplicateBlock(doc: LayoutDoc, id: string, newId: string): LayoutDoc {
  const block = doc.blocks.get(id)
  if (!block || doc.blocks.has(newId)) return doc
  const copy = {
    ...block,
    ...clampGeometry({ ...block, x: block.x + 1, y: block.y + 1 }),
    id: newId,
    props: { ...block.props },
  } as Block
  const blocks = new Map(doc.blocks)
  blocks.set(newId, copy)
  const order = doc.order.slice()
  order.splice(order.indexOf(id) + 1, 0, newId)
  return { blocks, order }
}

/** Moves a block to a new stacking position (0 = back, last = front). */
export function reorderBlock(doc: LayoutDoc, id: string, toIndex: number): LayoutDoc {
  const from = doc.order.indexOf(id)
  const to = Math.min(doc.order.length - 1, Math.max(0, toIndex))
  if (from === -1 || from === to) return doc
  return { blocks: doc.blocks, order: moveItem(doc.order, from, to) }
}
