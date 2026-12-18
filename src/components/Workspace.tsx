import {
  type Announcements,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { memo, useCallback, useRef, useState } from 'react'
import { blockDefinitions } from '../blocks/definitions'
import { GRID_COLUMNS, ROW_HEIGHT_PX } from '../config/limits'
import { CANVAS_DROP_ID, readPaletteDrag } from '../dnd/dragTypes'
import { getBuilderState } from '../hooks/useBuilder'
import type { BlockType } from '../types/block'
import { Canvas } from './Canvas'
import { LayersPanel } from './LayersPanel'
import { Palette, PaletteCard } from './Palette'
import paletteStyles from './Palette.module.css'
import { PropertiesPanel } from './PropertiesPanel'
import styles from './Workspace.module.css'

function labelFor(data: unknown): string {
  const drag = readPaletteDrag(data)
  return drag ? `new ${blockDefinitions[drag.blockType].label} block` : 'item'
}

const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${labelFor(active.data.current)}.`,
  onDragOver: ({ active, over }) =>
    over ? `${labelFor(active.data.current)} is over the canvas.` : undefined,
  onDragEnd: ({ active }) => `Dropped ${labelFor(active.data.current)}.`,
  onDragCancel: ({ active }) => `Cancelled dragging ${labelFor(active.data.current)}.`,
}

/**
 * The editor: palette, layers, canvas and properties panel.
 *
 * dnd-kit handles dragging new blocks from the palette (a handful of
 * draggables and one drop target). Moving and resizing blocks already on the
 * canvas uses the lighter useGridDrag hook, which keeps React out of the drag.
 */
export const Workspace = memo(function Workspace() {
  const gridRef = useRef<HTMLDivElement | null>(null)
  const [paletteDrag, setPaletteDrag] = useState<BlockType | null>(null)

  const sensors = useSensors(
    // A few pixels of movement before a drag starts, so clicks still add.
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    // Long-press on touch, so a swipe still scrolls the palette.
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
  )

  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    setPaletteDrag(readPaletteDrag(active.data.current)?.blockType ?? null)
  }, [])

  const handleDragEnd = useCallback(({ active, over }: DragEndEvent) => {
    setPaletteDrag(null)
    const data = readPaletteDrag(active.data.current)
    const rect = active.rect.current.translated
    const grid = gridRef.current
    if (!data || !rect || !grid || over?.id !== CANVAS_DROP_ID) return
    // Measured at drop time: the canvas may have scrolled during the drag.
    const canvas = grid.getBoundingClientRect()
    const colWidth = canvas.width / GRID_COLUMNS
    // Out-of-range cells are clamped onto the canvas by the store.
    getBuilderState().actions.addBlock(data.blockType, {
      x: Math.round((rect.left - canvas.left) / colWidth),
      y: Math.round((rect.top - canvas.top) / ROW_HEIGHT_PX),
    })
  }, [])

  const handleDragCancel = useCallback(() => setPaletteDrag(null), [])

  return (
    <DndContext
      sensors={sensors}
      accessibility={{ announcements }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className={styles.workspace}>
        <aside className={styles.sidebar} aria-label="Blocks and layers">
          <Palette />
          <LayersPanel />
        </aside>
        <div className={styles.canvas}>
          <Canvas gridRef={gridRef} />
        </div>
        <PropertiesPanel />
      </div>
      <DragOverlay dropAnimation={null}>
        {paletteDrag && (
          <div className={`${paletteStyles.item} ${styles.overlay}`}>
            <PaletteCard type={paletteDrag} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
})
