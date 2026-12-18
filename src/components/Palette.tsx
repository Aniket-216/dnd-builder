import { useDraggable } from '@dnd-kit/core'
import { memo, useCallback, useMemo } from 'react'
import { BLOCK_TYPES, blockDefinitions } from '../blocks/definitions'
import type { PaletteDragData } from '../dnd/dragTypes'
import { useBuilderActions } from '../hooks/useBuilder'
import type { BlockType } from '../types/block'
import { blockIcons } from './icons'
import styles from './Palette.module.css'

/** The look of a palette item, shared with the drag overlay. */
export function PaletteCard({ type }: { type: BlockType }) {
  const def = blockDefinitions[type]
  const Icon = blockIcons[type]
  return (
    <>
      <span className={styles.icon}>
        <Icon />
      </span>
      <span className={styles.text}>
        <span className={styles.label}>{def.label}</span>
        <span className={styles.description}>{def.description}</span>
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
        className={`${styles.item} ${isDragging ? styles.dragging : ''}`}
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
    <section className={styles.palette} aria-labelledby="palette-heading">
      <h2 id="palette-heading" className="panel-heading">
        Blocks
      </h2>
      <ul className={styles.list}>
        {BLOCK_TYPES.map((type) => (
          <PaletteItem key={type} type={type} />
        ))}
      </ul>
      <p className={styles.hint}>Drag onto the canvas, or click to add.</p>
    </section>
  )
})
