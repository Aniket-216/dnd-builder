import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useVirtualizer } from '@tanstack/react-virtual'
import { GripVertical } from 'lucide-react'
import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { blockDefinitions } from '@/blocks/definitions'
import { Badge } from '@/components/ui/badge'
import { useBlock, useBlockOrder, useBuilderActions, useIsSelected } from '@/hooks/useBuilder'
import { cn } from '@/lib/utils'
import type { Block } from '@/types/block'
import { blockIcons } from './blockIcons'
import { PanelHeading } from './PanelHeading'

const ROW_HEIGHT = 36

const rowClass = 'flex h-[34px] w-full items-center rounded-md bg-background hover:bg-muted'
const handleClass =
  'grid h-full w-6 flex-none cursor-grab touch-none place-items-center text-muted-foreground/70 focus-visible:rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
const selectClass =
  'flex h-full min-w-0 flex-1 items-center gap-2 px-1.5 text-left text-[13px] text-foreground focus-visible:rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'

function describe(block: Block): string {
  switch (block.type) {
    case 'text':
      return block.props.text.trim().slice(0, 40) || 'Empty text'
    case 'image':
      return block.props.alt || (block.props.src ? 'Image' : 'No image yet')
    case 'button':
      return block.props.label || 'Button'
    case 'container':
      return 'Container'
  }
}

function LayerLabel({ block }: { block: Block }) {
  const Icon = blockIcons[block.type]
  return (
    <>
      <Icon className="size-4 flex-none text-muted-foreground" aria-hidden="true" />
      <span className="truncate">{describe(block)}</span>
    </>
  )
}

const LayerRow = memo(function LayerRow({ id, start }: { id: string; start: number }) {
  const block = useBlock(id)
  const selected = useIsSelected(id)
  const { select } = useBuilderActions()
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  if (!block) return null
  return (
    <li
      ref={setNodeRef}
      className={cn(
        rowClass,
        'absolute top-0 left-0',
        selected && 'bg-accent hover:bg-accent',
        isDragging && 'opacity-40',
      )}
      style={{
        transform: `translateY(${start}px) ${CSS.Transform.toString(transform) ?? ''}`,
        transition,
      }}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className={handleClass}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${blockDefinitions[block.type].label} layer`}
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={selectClass}
        aria-pressed={selected}
        onClick={() => select(id)}
      >
        <LayerLabel block={block} />
      </button>
    </li>
  )
})

function OverlayRow({ id }: { id: string }) {
  const block = useBlock(id)
  if (!block) return null
  return (
    <div className={cn(rowClass, 'shadow-lg')}>
      <span className={handleClass}>
        <GripVertical className="size-4" aria-hidden="true" />
      </span>
      <span className={selectClass}>
        <LayerLabel block={block} />
      </span>
    </div>
  )
}

/**
 * Stacking order of the blocks (top of the list = front-most), reorderable by
 * drag or keyboard. Virtualised: only the visible rows are mounted, so the
 * list stays fast with thousands of blocks.
 */
export const LayersPanel = memo(function LayersPanel() {
  const order = useBlockOrder()
  const { reorderBlock } = useBuilderActions()
  const displayIds = useMemo(() => order.toReversed(), [order])
  const scrollRef = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  const virtualizer = useVirtualizer({
    count: displayIds.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  })

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    setActiveId(String(active.id))
  }, [])

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveId(null)
      if (!over || active.id === over.id) return
      const displayIndex = displayIds.indexOf(String(over.id))
      if (displayIndex !== -1) reorderBlock(String(active.id), order.length - 1 - displayIndex)
    },
    [displayIds, order.length, reorderBlock],
  )

  const handleDragCancel = useCallback(() => setActiveId(null), [])

  return (
    <section
      className="flex min-h-40 flex-1 flex-col border-t px-3 pt-4 pb-4 md:px-4"
      aria-labelledby="layers-heading"
    >
      <PanelHeading id="layers-heading" className="flex items-center gap-1.5">
        Layers
        <Badge variant="secondary" className="px-1.5 py-0 text-[11px]">
          {order.length}
        </Badge>
      </PanelHeading>
      {order.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">Blocks you add appear here.</p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext items={displayIds} strategy={verticalListSortingStrategy}>
            {/* data-own-shortcuts: arrow keys here sort layers, not move blocks. */}
            <div
              ref={scrollRef}
              className="max-h-[220px] min-h-30 flex-1 overflow-y-auto overscroll-contain md:max-h-[420px]"
              data-own-shortcuts
            >
              <ul className="relative" style={{ height: virtualizer.getTotalSize() }}>
                {virtualizer.getVirtualItems().map((item) => (
                  <LayerRow
                    key={displayIds[item.index]}
                    id={displayIds[item.index]}
                    start={item.start}
                  />
                ))}
              </ul>
            </div>
          </SortableContext>
          <DragOverlay>{activeId && <OverlayRow id={activeId} />}</DragOverlay>
        </DndContext>
      )}
    </section>
  )
})
