import { memo, useCallback } from 'react'
import { blockDefinitions, type FieldDef } from '../blocks/definitions'
import { GRID_COLUMNS, MAX_BLOCK_ROWS, MAX_ROWS } from '../config/limits'
import { useBuilderActions, useSelectedBlock } from '../hooks/useBuilder'
import type { Block, Geometry } from '../types/block'
import { ColorField } from './fields/ColorField'
import { NumberField } from './fields/NumberField'
import { SelectField } from './fields/SelectField'
import { TextField } from './fields/TextField'
import { UrlField } from './fields/UrlField'
import { BackIcon, CopyIcon, FrontIcon, TrashIcon } from './icons'
import styles from './PropertiesPanel.module.css'

type ChangeHandler = (key: string, value: unknown) => void

/** Picks the right input for a field definition from the block registry. */
function PropField({
  field,
  value,
  onChange,
}: {
  field: FieldDef<Record<string, unknown>>
  value: unknown
  onChange: ChangeHandler
}) {
  const set = (next: unknown) => onChange(field.key, next)
  switch (field.kind) {
    case 'text':
      return (
        <TextField
          label={field.label}
          value={String(value)}
          maxLength={field.maxLength}
          multiline={field.multiline}
          placeholder={field.placeholder}
          onChange={set}
        />
      )
    case 'url':
      return (
        <UrlField
          label={field.label}
          value={String(value)}
          placeholder={field.placeholder}
          onChange={set}
        />
      )
    case 'number':
      return (
        <NumberField
          label={field.label}
          value={Number(value)}
          min={field.min}
          max={field.max}
          unit={field.unit}
          onChange={set}
        />
      )
    case 'color':
      return (
        <ColorField
          label={field.label}
          value={String(value)}
          allowTransparent={field.allowTransparent}
          onChange={set}
        />
      )
    case 'select':
      return (
        <SelectField
          label={field.label}
          value={String(value)}
          options={field.options}
          onChange={set}
        />
      )
  }
}

function LayoutFields({ block }: { block: Block }) {
  const { setGeometry } = useBuilderActions()
  const set = (key: keyof Geometry) => (value: number) => setGeometry(block.id, { [key]: value })
  return (
    <div className={styles.grid2}>
      <NumberField
        label="Column"
        value={block.x}
        min={0}
        max={GRID_COLUMNS - block.w}
        onChange={set('x')}
      />
      <NumberField
        label="Row"
        value={block.y}
        min={0}
        max={MAX_ROWS - block.h}
        onChange={set('y')}
      />
      <NumberField
        label="Width (cols)"
        value={block.w}
        min={1}
        max={GRID_COLUMNS}
        onChange={set('w')}
      />
      <NumberField
        label="Height (rows)"
        value={block.h}
        min={1}
        max={MAX_BLOCK_ROWS}
        onChange={set('h')}
      />
    </div>
  )
}

function SelectedBlockEditor({ block }: { block: Block }) {
  const { updateProps, duplicateBlock, bringToFront, sendToBack, removeBlock } = useBuilderActions()
  const def = blockDefinitions[block.type]
  const fields = def.fields as readonly FieldDef<Record<string, unknown>>[]
  const props = block.props as unknown as Record<string, unknown>
  const { id } = block

  const handleChange = useCallback<ChangeHandler>(
    (key, value) => updateProps(id, { [key]: value }),
    [updateProps, id],
  )

  return (
    <>
      <header className={styles.header}>
        <h2 className="panel-heading">{def.label}</h2>
        <div className={styles.actions}>
          <button
            type="button"
            className="icon-button"
            title="Duplicate (Ctrl+D)"
            aria-label="Duplicate block"
            onClick={() => duplicateBlock(id)}
          >
            <CopyIcon />
          </button>
          <button
            type="button"
            className="icon-button"
            title="Bring to front"
            aria-label="Bring to front"
            onClick={() => bringToFront(id)}
          >
            <FrontIcon />
          </button>
          <button
            type="button"
            className="icon-button"
            title="Send to back"
            aria-label="Send to back"
            onClick={() => sendToBack(id)}
          >
            <BackIcon />
          </button>
          <button
            type="button"
            className="icon-button danger"
            title="Delete (Del)"
            aria-label="Delete block"
            onClick={() => removeBlock(id)}
          >
            <TrashIcon />
          </button>
        </div>
      </header>

      <section className={styles.section} aria-label="Content and style">
        {fields.map((field) => (
          <PropField
            key={field.key}
            field={field}
            value={props[field.key]}
            onChange={handleChange}
          />
        ))}
      </section>

      <section className={styles.section} aria-labelledby="layout-heading">
        <h3 id="layout-heading" className={styles.subheading}>
          Position and size
        </h3>
        <LayoutFields block={block} />
      </section>
    </>
  )
}

/**
 * Edits the selected block. Every change goes through the store, which
 * validates it, so the canvas updates live from the same single source of truth.
 */
export const PropertiesPanel = memo(function PropertiesPanel() {
  const block = useSelectedBlock()
  return (
    <aside className={styles.panel} aria-label="Properties">
      {block ? (
        // Keyed by id: switching blocks resets drafts and errors in the fields.
        <SelectedBlockEditor key={block.id} block={block} />
      ) : (
        <div className={styles.empty}>
          <h2 className="panel-heading">Properties</h2>
          <p>Select a block on the canvas to edit its content, style and size.</p>
          <ul className={styles.shortcuts}>
            <li>
              <kbd>Arrows</kbd> move the selected block (<kbd>Shift</kbd> for bigger steps)
            </li>
            <li>
              <kbd>Del</kbd> delete · <kbd>Ctrl</kbd>+<kbd>D</kbd> duplicate
            </li>
            <li>
              <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> redo
            </li>
          </ul>
        </div>
      )}
    </aside>
  )
})
