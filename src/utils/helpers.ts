import {
  CANVAS_MIN_ROWS,
  CANVAS_SPARE_ROWS,
  GRID_COLUMNS,
  MAX_BLOCK_ROWS,
  MAX_ROWS,
} from '../config/limits'
import type { Geometry, LayoutDoc } from '../types/block'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Keeps a block inside the canvas, whatever it was dragged, typed or imported to. */
export function clampGeometry(g: Geometry): Geometry {
  const w = clamp(Math.round(g.w), 1, GRID_COLUMNS)
  const h = clamp(Math.round(g.h), 1, MAX_BLOCK_ROWS)
  return {
    w,
    h,
    x: clamp(Math.round(g.x), 0, GRID_COLUMNS - w),
    y: clamp(Math.round(g.y), 0, MAX_ROWS - h),
  }
}

export function sameGeometry(a: Geometry, b: Geometry): boolean {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h
}

export const ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/

/** Random block id. Uses getRandomValues, which unlike randomUUID also works on plain http. */
export function createId(): string {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  return `b-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

/** First row below every block: where click-to-add places new blocks. */
export function bottomRow(doc: LayoutDoc): number {
  let bottom = 0
  for (const block of doc.blocks.values()) {
    bottom = Math.max(bottom, block.y + block.h)
  }
  return bottom
}

const rowsCache = new WeakMap<LayoutDoc, number>()

/** Rows the canvas needs. Memoised per document, so selectors calling it stay cheap. */
export function canvasRows(doc: LayoutDoc): number {
  let rows = rowsCache.get(doc)
  if (rows === undefined) {
    rows = Math.max(CANVAS_MIN_ROWS, bottomRow(doc) + CANVAS_SPARE_ROWS)
    rowsCache.set(doc, rows)
  }
  return rows
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}
