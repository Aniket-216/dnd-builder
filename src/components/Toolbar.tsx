import { Download, Redo2, Trash2, Undo2, Upload, Zap } from 'lucide-react'
import { memo, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Separator } from '@/components/ui/separator'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  getBuilderState,
  useBlockCount,
  useBuilderActions,
  useHistoryAvailability,
} from '@/hooks/useBuilder'
import { notify } from '@/state/toastStore'
import { bottomRow } from '@/utils/helpers'
import { downloadLayout } from '@/utils/serialize'
import { generateStressBlocks } from '@/utils/stressTest'
import { SaveIndicator } from './SaveIndicator'

export type Mode = 'edit' | 'preview'
export type Device = 'desktop' | 'tablet' | 'mobile'

interface ToolbarProps {
  mode: Mode
  device: Device
  onModeChange: (mode: Mode) => void
  onDeviceChange: (device: Device) => void
  onImport: () => void
}

const STRESS_COUNT = 500

const DEVICES: { value: Device; label: string }[] = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'mobile', label: 'Mobile' },
]

const isMode = (value: string): value is Mode => value === 'edit' || value === 'preview'
const isDevice = (value: string): value is Device => DEVICES.some((d) => d.value === value)

/** Text label that collapses to icon-only on phones (still read by screen readers). */
const Label = ({ children }: { children: string }) => (
  <span className="max-md:sr-only">{children}</span>
)

export const Toolbar = memo(function Toolbar({
  mode,
  device,
  onModeChange,
  onDeviceChange,
  onImport,
}: ToolbarProps) {
  const { undo, redo, clear, addBlocks } = useBuilderActions()
  const { canUndo, canRedo } = useHistoryAvailability()
  const count = useBlockCount()
  const editing = mode === 'edit'

  const handleExport = useCallback(() => {
    downloadLayout(getBuilderState().doc)
    notify({ tone: 'success', message: 'Layout exported as layout.json.' })
  }, [])

  const handleClear = useCallback(() => {
    clear()
    notify({ tone: 'info', message: 'Canvas cleared.', action: { label: 'Undo', onAction: undo } })
  }, [clear, undo])

  const handleStress = useCallback(() => {
    const doc = getBuilderState().doc
    addBlocks(generateStressBlocks(STRESS_COUNT, bottomRow(doc)))
    notify({ tone: 'info', message: `Added ${STRESS_COUNT} blocks for performance testing.` })
  }, [addBlocks])

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-background px-4 py-2">
      <div className="flex items-center gap-2.5">
        <span
          className="size-6 rounded-md bg-linear-to-br from-primary to-violet-500"
          aria-hidden="true"
        />
        <h1 className="text-base font-bold">DnD Builder</h1>
      </div>

      <div
        className="flex flex-wrap items-center gap-1.5"
        role="toolbar"
        aria-label="Layout actions"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={undo}
              disabled={!editing || !canUndo}
              aria-label="Undo"
            >
              <Undo2 aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Undo <Kbd>Ctrl+Z</Kbd>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={redo}
              disabled={!editing || !canRedo}
              aria-label="Redo"
            >
              <Redo2 aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Redo <Kbd>Ctrl+Shift+Z</Kbd>
          </TooltipContent>
        </Tooltip>
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-5" />
        <Button variant="outline" size="sm" onClick={onImport} disabled={!editing}>
          <Upload aria-hidden="true" />
          <Label>Import</Label>
        </Button>
        <Button variant="outline" size="sm" onClick={handleExport} disabled={count === 0}>
          <Download aria-hidden="true" />
          <Label>Export</Label>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleClear}
          disabled={!editing || count === 0}
        >
          <Trash2 aria-hidden="true" />
          <Label>Clear</Label>
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={handleStress} disabled={!editing}>
              <Zap aria-hidden="true" />
              <Label>{`+${STRESS_COUNT}`}</Label>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Add {STRESS_COUNT} blocks to test performance</TooltipContent>
        </Tooltip>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!editing && (
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={device}
            onValueChange={(value) => isDevice(value) && onDeviceChange(value)}
            aria-label="Preview width"
          >
            {DEVICES.map((d) => (
              <ToggleGroupItem key={d.value} value={d.value} className="px-3">
                {d.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={mode}
          onValueChange={(value) => isMode(value) && onModeChange(value)}
          aria-label="Mode"
        >
          <ToggleGroupItem value="edit" className="px-3">
            Edit
          </ToggleGroupItem>
          <ToggleGroupItem value="preview" className="px-3">
            Preview
          </ToggleGroupItem>
        </ToggleGroup>
        <SaveIndicator />
      </div>
    </header>
  )
})
