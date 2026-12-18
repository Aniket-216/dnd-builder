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
import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { blockDefinitions } from '../blocks/definitions'
import { useBlock, useBlockOrder, useBuilderActions, useIsSelected } from '../hooks/useBuilder'
import type { Block } from '../types/block'
import { blockIcons, GripIcon } from './icons'
import styles from './LayersPanel.module.css'

const ROW_HEIGHT = 36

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
      <span className={styles.typeIcon}>
        <Icon />
      </span>
      <span className={styles.name}>{describe(block)}</span>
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
      className={`${styles.row} ${selected ? styles.selected : ''} ${isDragging ? styles.dragging : ''}`}
      style={{
        transform: `translateY(${start}px) ${CSS.Transform.toString(transform) ?? ''}`,
        transition,
      }}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className={styles.handle}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${blockDefinitions[block.type].label} layer`}
      >
        <GripIcon />
      </button>
      <button
        type="button"
        className={styles.select}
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
    <div className={`${styles.row} ${styles.overlay}`}>
      <span className={styles.handle}>
        <GripIcon />
      </span>
      <span className={styles.select}>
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
    <section className={styles.panel} aria-labelledby="layers-heading">
      <h2 id="layers-heading" className="panel-heading">
        Layers <span className={styles.count}>{order.length}</span>
      </h2>
      {order.length === 0 ? (
        <p className={styles.empty}>Blocks you add appear here.</p>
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
            <div ref={scrollRef} className={styles.scroller} data-own-shortcuts>
              <ul className={styles.list} style={{ height: virtualizer.getTotalSize() }}>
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
