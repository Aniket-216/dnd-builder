import { useDraggable } from '@dnd-kit/core'
import { memo, useCallback, useMemo } from 'react'
import { BLOCK_TYPES, blockDefinitions } from '@/blocks/definitions'
import type { PaletteDragData } from '@/dnd/dragTypes'
import { useBuilderActions } from '@/hooks/useBuilder'
import { cn } from '@/lib/utils'
import type { BlockType } from '@/types/block'
import { blockIcons } from './blockIcons'
import { PanelHeading } from './PanelHeading'

export const paletteCardClass =
  'flex w-full items-center gap-2.5 rounded-lg border bg-background p-2.5 text-left text-foreground transition-[border-color,box-shadow] hover:border-primary hover:shadow-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'

/** The look of a palette item, shared with the drag overlay. */
export function PaletteCard({ type }: { type: BlockType }) {
  const def = blockDefinitions[type]
  const Icon = blockIcons[type]
  return (
    <>
      <span className="grid size-8 flex-none place-items-center rounded-md bg-accent text-primary">
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <span className="grid min-w-0">
        <span className="font-semibold">{def.label}</span>
        <span className="truncate text-xs text-muted-foreground">{def.description}</span>
      </span>
    </>
  )
}

const PaletteItem = memo(function PaletteItem({ type }: { type: BlockType }) {
  const { addBlock } = useBuilderActions()
  const data = useMemo<PaletteDragData>(() => ({ kind: 'palette', blockType: type }), [type])
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${type}`,
    data,
  })
  const handleClick = useCallback(() => addBlock(type), [addBlock, type])

  return (
    <li>
      <button
        ref={setNodeRef}
        type="button"
        className={cn(
          paletteCardClass,
          'cursor-grab touch-manipulation',
          isDragging && 'opacity-50',
        )}
        {...attributes}
        {...listeners}
        aria-roledescription="draggable block type"
        aria-label={`Add ${blockDefinitions[type].label} block`}
        onClick={handleClick}
      >
        <PaletteCard type={type} />
      </button>
    </li>
  )
})

/** Block types the user can add, by dragging onto the canvas or by click / Enter. */
export const Palette = memo(function Palette() {
  return (
    <section className="p-3 md:p-4" aria-labelledby="palette-heading">
      <PanelHeading id="palette-heading">Blocks</PanelHeading>
      {/* Small screens: a horizontal strip above the canvas. */}
      <ul className="grid gap-2 max-md:auto-cols-[minmax(150px,1fr)] max-md:grid-flow-col max-md:overflow-x-auto max-md:pb-1">
        {BLOCK_TYPES.map((type) => (
          <PaletteItem key={type} type={type} />
        ))}
      </ul>
      <p className="mt-2.5 text-xs text-muted-foreground">Drag onto the canvas, or click to add.</p>
    </section>
  )
})
