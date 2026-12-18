import type { CSSProperties } from 'react'
import type { Geometry } from '../types/block'

/**
 * Grid placement as CSS custom properties. The stylesheet turns them into
 * grid-column / grid-row, which lets a container query override placement
 * (stacking on narrow screens) without fighting inline styles.
 */
export function gridItemStyle(g: Geometry, z?: number): CSSProperties {
  return {
    '--x': g.x + 1,
    '--y': g.y + 1,
    '--w': g.w,
    '--h': g.h,
    ...(z === undefined ? null : { '--z': z }),
  } as CSSProperties
}
