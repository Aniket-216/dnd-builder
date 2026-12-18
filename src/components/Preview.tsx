import { type CSSProperties, memo, useMemo } from 'react'
import { useLayoutDoc } from '../hooks/useBuilder'
import type { Block } from '../types/block'
import { bottomRow } from '../utils/helpers'
import { gridItemStyle } from '../utils/layoutStyle'
import { BlockContent } from './BlockContent'
import styles from './Preview.module.css'
import type { Device } from './Toolbar'

const DEVICE_WIDTHS: Record<Device, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
}

/**
 * The produced page, as visitors would see it. Wide screens keep the 12-column
 * grid; narrow ones (container query, so it also works inside the device
 * frame) stack blocks in reading order: top to bottom, then left to right.
 */
export const Preview = memo(function Preview({ device }: { device: Device }) {
  const doc = useLayoutDoc()

  const items = useMemo(() => {
    const list: { block: Block; z: number }[] = []
    doc.order.forEach((id, z) => {
      const block = doc.blocks.get(id)
      if (block) list.push({ block, z })
    })
    // Reading order for the stacked layout; z keeps overlaps right on the grid.
    return list.sort((a, b) => a.block.y - b.block.y || a.block.x - b.block.x)
  }, [doc])

  const gridStyle = useMemo(() => ({ '--rows': bottomRow(doc) }) as CSSProperties, [doc])

  return (
    <div className={styles.stage}>
      <div className={styles.frame} style={{ maxWidth: DEVICE_WIDTHS[device] }}>
        {items.length === 0 ? (
          <p className={styles.empty}>Nothing to preview yet. Add some blocks in the editor.</p>
        ) : (
          <div className={styles.page}>
            <div className={styles.grid} style={gridStyle}>
              {items.map(({ block, z }) => (
                <div key={block.id} className={styles.item} style={gridItemStyle(block, z)}>
                  <BlockContent block={block} editing={false} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
})
