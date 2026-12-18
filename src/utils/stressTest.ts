import { createBlock } from '../blocks/definitions'
import type { Block, BlockType } from '../types/block'
import { clampGeometry, createId } from './helpers'

const CYCLE: BlockType[] = ['text', 'button', 'container', 'image']

/**
 * Generates many small blocks below the existing layout, for checking that
 * dragging and editing stay smooth at scale. Only runs when the user asks for it.
 */
export function generateStressBlocks(count: number, startRow: number): Block[] {
  const perRow = 4
  return Array.from({ length: count }, (_, i) => {
    const type = CYCLE[i % CYCLE.length]
    const block = createBlock(type, createId(), { x: 0, y: 0 })
    // Size first, then position, so wide default sizes don't clamp x to 0.
    const sized = {
      ...block,
      ...clampGeometry({
        x: (i % perRow) * 3,
        y: startRow + Math.floor(i / perRow) * 3,
        w: 3,
        h: 3,
      }),
    }
    if (sized.type === 'text')
      sized.props = { ...sized.props, text: `Block ${i + 1}`, fontSize: 14 }
    if (sized.type === 'button')
      sized.props = { ...sized.props, label: `Button ${i + 1}`, fontSize: 13 }
    return sized as Block
  })
}
