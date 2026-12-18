import { GRID_COLUMNS, ROW_HEIGHT_PX } from '../config/limits'
import { pixelsToCells } from './gridMath'

const start = { x: 2, y: 3, w: 4, h: 2 }
const col = 50

describe('pixelsToCells', () => {
  it('snaps to the nearest cell', () => {
    expect(pixelsToCells('move', start, 74, ROW_HEIGHT_PX * 1.4, col)).toEqual({ dx: 1, dy: 1 })
    expect(pixelsToCells('move', start, 76, ROW_HEIGHT_PX * 1.6, col)).toEqual({ dx: 2, dy: 2 })
  })

  it('keeps a moved block on the canvas', () => {
    expect(pixelsToCells('move', start, -10_000, -10_000, col)).toEqual({ dx: -2, dy: -3 })
    expect(pixelsToCells('move', start, 10_000, 0, col).dx).toBe(GRID_COLUMNS - start.w - start.x)
  })

  it('keeps a resized block at least one cell and inside the canvas', () => {
    expect(pixelsToCells('resize', start, -10_000, -10_000, col)).toEqual({ dx: -3, dy: -1 })
    expect(pixelsToCells('resize', start, 10_000, 0, col).dx).toBe(GRID_COLUMNS - start.x - start.w)
  })
})
