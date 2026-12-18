import { useDroppable } from '@dnd-kit/core'
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type RefObject,
  useCallback,
  useMemo,
  useRef,
} from 'react'
import { CANVAS_DROP_ID } from '@/dnd/dragTypes'
import { useBlockOrder, useBuilderActions, useCanvasRows } from '@/hooks/useBuilder'
import { useGridDrag } from '@/hooks/useGridDrag'
import { cn } from '@/lib/utils'
import { CanvasBlock } from './Block'

interface CanvasProps {
  /** The grid element, also measured by the workspace for palette drops. */
  gridRef: RefObject<HTMLDivElement | null>
}

function blockIdOf(target: EventTarget): string | undefined {
  return target instanceof Element
    ? target.closest<HTMLElement>('[data-block-id]')?.dataset.blockId
    : undefined
}

/**
 * The editor canvas: a 12-column grid rendered from the layout state.
 * Subscribes only to the block order and row count. Adding a block renders
 * just the new one, since every CanvasBlock is memoised by id. Pointer, click
 * and key events are delegated here instead of attached to each block.
 */
export const Canvas = memo(function Canvas({ gridRef }: CanvasProps) {
  const order = useBlockOrder()
  const rows = useCanvasRows()
  const { select } = useBuilderActions()
  const scrollerRef = useRef<HTMLElement>(null)
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROP_ID })
  const handlePointerDown = useGridDrag(gridRef, scrollerRef)

  const setGridRef = useCallback(
    (node: HTMLDivElement | null) => {
      gridRef.current = node
      setNodeRef(node)
    },
    [gridRef, setNodeRef],
  )

  const gridStyle = useMemo(() => ({ '--rows': rows }) as CSSProperties, [rows])

  // Clicking a block selects it; clicking empty canvas clears the selection.
  const handleClick = useCallback(
    (event: MouseEvent) => select(blockIdOf(event.target) ?? null),
    [select],
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      const id = blockIdOf(event.target)
      if (id) {
        event.preventDefault()
        select(id)
      }
    },
    [select],
  )

  return (
    <section
      ref={scrollerRef}
      className="relative h-full overflow-auto bg-canvas p-3 md:p-6"
      aria-label="Canvas"
      data-canvas
    >
      {/* Events are delegated from the focusable blocks (role="button") inside. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: see above */}
      <div
        ref={setGridRef}
        className={cn(
          'relative mx-auto grid max-w-[1200px] min-w-[360px] grid-cols-12 rounded-xl bg-background bg-snap-grid shadow-sm transition-shadow',
          '[grid-template-rows:repeat(var(--rows),var(--spacing-row))]',
          isOver && 'ring-2 ring-primary',
        )}
        style={gridStyle}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {order.map((id) => (
          <CanvasBlock key={id} id={id} />
        ))}
      </div>
      {order.length === 0 && (
        <div className="pointer-events-none absolute top-[120px] left-1/2 w-[min(320px,80%)] -translate-x-1/2 text-center text-muted-foreground">
          <p className="mb-1 text-base font-semibold text-foreground">Your canvas is empty</p>
          <p>Drag a block from the palette, or click one to add it.</p>
        </div>
      )}
    </section>
  )
})
