import type { BlockType } from '../types/block'

export const CANVAS_DROP_ID = 'canvas'

/** Data attached to palette draggables (dnd-kit), read by the drop handler. */
export interface PaletteDragData {
  kind: 'palette'
  blockType: BlockType
}

export function readPaletteDrag(data: unknown): PaletteDragData | undefined {
  return data && typeof data === 'object' && 'kind' in data && data.kind === 'palette'
    ? (data as PaletteDragData)
    : undefined
}
