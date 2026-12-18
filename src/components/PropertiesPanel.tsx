import { BringToFront, Copy, type LucideIcon, SendToBack, Trash2 } from 'lucide-react'
import { memo, useCallback } from 'react'
import { blockDefinitions, type FieldDef } from '@/blocks/definitions'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { GRID_COLUMNS, MAX_BLOCK_ROWS, MAX_ROWS } from '@/config/limits'
import { useBuilderActions, useSelectedBlock } from '@/hooks/useBuilder'
import { cn } from '@/lib/utils'
import type { Block, Geometry } from '@/types/block'
import { ColorField } from './fields/ColorField'
import { NumberField } from './fields/NumberField'
import { SelectField } from './fields/SelectField'
import { TextField } from './fields/TextField'
import { UrlField } from './fields/UrlField'
import { PanelHeading } from './PanelHeading'

const sectionClass = 'grid gap-3.5 border-b p-4'

/** Icon-only button with a tooltip that also serves as its accessible name. */
function IconAction({
  label,
  shortcut,
  icon: Icon,
  danger,
  onClick,
}: {
  label: string
  shortcut?: string
  icon: LucideIcon
  danger?: boolean
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          className={cn(
            'text-muted-foreground',
            danger && 'hover:bg-destructive/10 hover:text-destructive',
          )}
          onClick={onClick}
        >
          <Icon aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {label}
        {shortcut && <Kbd className="ml-1.5">{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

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
    <div className="grid grid-cols-2 gap-3">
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
      <header className="sticky top-0 z-1 flex items-center justify-between gap-2 border-b bg-background px-4 py-2.5">
        <PanelHeading className="mb-0">{def.label}</PanelHeading>
        <div className="flex gap-0.5">
          <IconAction
            label="Duplicate block"
            shortcut="Ctrl+D"
            icon={Copy}
            onClick={() => duplicateBlock(id)}
          />
          <IconAction label="Bring to front" icon={BringToFront} onClick={() => bringToFront(id)} />
          <IconAction label="Send to back" icon={SendToBack} onClick={() => sendToBack(id)} />
          <IconAction
            label="Delete block"
            shortcut="Del"
            icon={Trash2}
            danger
            onClick={() => removeBlock(id)}
          />
        </div>
      </header>

      <section
        className={cn(sectionClass, 'md:max-xl:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]')}
        aria-label="Content and style"
      >
        {fields.map((field) => (
          <PropField
            key={field.key}
            field={field}
            value={props[field.key]}
            onChange={handleChange}
          />
        ))}
      </section>

      <section className={sectionClass} aria-labelledby="layout-heading">
        <h3 id="layout-heading" className="text-[13px] font-semibold">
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
    <aside
      className="min-h-0 border-t bg-background md:col-start-2 md:max-h-[45vh] md:overflow-y-auto xl:col-start-3 xl:row-start-1 xl:max-h-none xl:border-t-0 xl:border-l"
      aria-label="Properties"
    >
      {block ? (
        // Keyed by id: switching blocks resets drafts and errors in the fields.
        <SelectedBlockEditor key={block.id} block={block} />
      ) : (
        <div className="p-4 text-muted-foreground">
          <PanelHeading>Properties</PanelHeading>
          <p>Select a block on the canvas to edit its content, style and size.</p>
          <ul className="mt-4 grid gap-1.5 text-xs">
            <li>
              <Kbd>Arrows</Kbd> move the selected block (<Kbd>Shift</Kbd> for bigger steps)
            </li>
            <li>
              <Kbd>Del</Kbd> delete · <Kbd>Ctrl</Kbd>+<Kbd>D</Kbd> duplicate
            </li>
            <li>
              <Kbd>Ctrl</Kbd>+<Kbd>Z</Kbd> undo · <Kbd>Ctrl</Kbd>+<Kbd>Shift</Kbd>+<Kbd>Z</Kbd> redo
            </li>
          </ul>
        </div>
      )}
    </aside>
  )
})
