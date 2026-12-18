import { memo, useEffect, useMemo, useRef } from 'react'
import { blockDefinitions } from '@/blocks/definitions'
import { useBlock, useIsSelected } from '@/hooks/useBuilder'
import { cn } from '@/lib/utils'
import { gridItemStyle } from '@/utils/layoutStyle'
import { BlockContent } from './BlockContent'

/**
 * Visual states. `data-dragging` is set directly on the element by
 * useGridDrag while a drag is in progress (no React render involved).
 */
const blockClass = cn(
  'relative grid-place-block min-h-0 min-w-0 cursor-grab touch-manipulation rounded-md select-none',
  'outline-1 outline-transparent outline-dashed hover:outline-input',
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid',
  'data-dragging:z-1000 data-dragging:shadow-lg data-dragging:outline-2 data-dragging:outline-primary data-dragging:outline-solid',
  'data-[dragging=move]:cursor-grabbing data-[dragging=move]:opacity-90 data-[dragging=move]:will-change-transform',
  // Live resize sets an explicit size; keep the block anchored at its cell.
  'data-[dragging=resize]:self-start data-[dragging=resize]:justify-self-start',
)

// Both variants are merged once at module load, not in every render:
// tailwind-merge is too slow to run for each of 1,000 blocks.
const selectedBlockClass = cn(
  blockClass,
  'z-1 outline-2 outline-offset-1 outline-primary outline-solid hover:outline-primary',
)

const handleClass = cn(
  'absolute -right-[7px] -bottom-[7px] z-2 size-3.5 cursor-nwse-resize touch-none rounded-full',
  'border-2 border-background bg-primary shadow-sm',
  // Larger hit area than the visible dot, for touch.
  "before:absolute before:-inset-2.5 before:content-['']",
)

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
      className={selected ? selectedBlockClass : blockClass}
      style={style}
      data-block-id={id}
      role="button"
      tabIndex={0}
      aria-label={`${blockDefinitions[block.type].label} block`}
      aria-pressed={selected}
    >
      <BlockContent block={block} editing />
      {/* Pointer-only affordance; keyboard users resize with the panel's size fields. */}
      {selected && <span className={handleClass} data-resize-handle aria-hidden="true" />}
    </div>
  )
})
