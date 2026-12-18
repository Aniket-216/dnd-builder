import { memo, useEffect, useMemo, useRef } from 'react'
import { blockDefinitions } from '../blocks/definitions'
import { useBlock, useIsSelected } from '../hooks/useBuilder'
import { gridItemStyle } from '../utils/layoutStyle'
import styles from './Block.module.css'
import { BlockContent } from './BlockContent'

/**
 * A block on the editor canvas. It has no event handlers of its own: the
 * canvas delegates pointer, click and key events (see useGridDrag). It
 * subscribes to its own block only, so editing, moving or dragging another
 * block never re-renders it, and a drag in progress re-renders nothing.
 */
export const CanvasBlock = memo(function CanvasBlock({ id }: { id: string }) {
  const block = useBlock(id)
  const selected = useIsSelected(id)
  const ref = useRef<HTMLDivElement>(null)

  // Keep a newly selected block (e.g. just added from the palette) in view.
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [selected])

  const x = block?.x ?? 0
  const y = block?.y ?? 0
  const w = block?.w ?? 1
  const h = block?.h ?? 1
  const style = useMemo(() => gridItemStyle({ x, y, w, h }), [x, y, w, h])

  if (!block) return null
  return (
    // A div, not a <button>: it holds the resize handle and arbitrary content.
    // biome-ignore lint/a11y/useSemanticElements: see above
    <div
      ref={ref}
      className={selected ? `${styles.block} ${styles.selected}` : styles.block}
      style={style}
      data-block-id={id}
      role="button"
      tabIndex={0}
      aria-label={`${blockDefinitions[block.type].label} block`}
      aria-pressed={selected}
    >
      <BlockContent block={block} editing />
      {/* Pointer-only affordance; keyboard users resize with the panel's size fields. */}
      {selected && <span className={styles.resizeHandle} data-resize-handle aria-hidden="true" />}
    </div>
  )
})
