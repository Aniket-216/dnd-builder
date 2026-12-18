import { type CSSProperties, memo, useMemo } from 'react'
import { useLayoutDoc } from '@/hooks/useBuilder'
import type { Block } from '@/types/block'
import { bottomRow } from '@/utils/helpers'
import { gridItemStyle } from '@/utils/layoutStyle'
import { BlockContent } from './BlockContent'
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
    <div className="h-full overflow-auto bg-canvas p-3 md:p-6">
      <div
        className="mx-auto rounded-xl bg-background shadow-md transition-[max-width] duration-200"
        style={{ maxWidth: DEVICE_WIDTHS[device] }}
      >
        {items.length === 0 ? (
          <p className="px-6 py-16 text-center text-muted-foreground">
            Nothing to preview yet. Add some blocks in the editor.
          </p>
        ) : (
          // Container query: stack when the page itself is narrow, whatever the window size.
          <div className="@container p-3 md:p-6">
            <div
              className="mx-auto grid max-w-[1200px] grid-cols-12 [grid-template-rows:repeat(var(--rows),var(--spacing-row))] @max-[560px]:flex @max-[560px]:flex-col @max-[560px]:gap-3"
              style={gridStyle}
            >
              {items.map(({ block, z }) => (
                <div
                  key={block.id}
                  className="z-(--z) grid-place-block min-h-0 min-w-0 @max-[560px]:h-[calc(var(--h)*var(--spacing-row))]"
                  style={gridItemStyle(block, z)}
                >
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
