import { GRID_COLUMNS, MAX_BLOCK_ROWS, MAX_ROWS, ROW_HEIGHT_PX } from '../config/limits'
import type { Geometry } from '../types/block'
import { clamp } from '../utils/helpers'

export type GridDragMode = 'move' | 'resize'

export interface CellDelta {
  dx: number
  dy: number
}

/**
 * Converts a pointer offset in pixels into a whole-cell change (snap to grid),
 * limited so the block stays on the canvas (move) or keeps at least one cell
 * and stays inside it (resize). Pure, so it is cheap per frame and testable.
 */
export function pixelsToCells(
  mode: GridDragMode,
  start: Geometry,
  offsetX: number,
  offsetY: number,
  colWidth: number,
): CellDelta {
  const dx = colWidth > 0 ? Math.round(offsetX / colWidth) : 0
  const dy = Math.round(offsetY / ROW_HEIGHT_PX)
  if (mode === 'move') {
    return {
      dx: clamp(dx, -start.x, GRID_COLUMNS - start.w - start.x),
      dy: clamp(dy, -start.y, MAX_ROWS - start.h - start.y),
    }
  }
  return {
    dx: clamp(dx, 1 - start.w, GRID_COLUMNS - start.x - start.w),
    dy: clamp(dy, 1 - start.h, MAX_BLOCK_ROWS - start.h),
  }
}
