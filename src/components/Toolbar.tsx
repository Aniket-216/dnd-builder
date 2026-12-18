import { memo, useCallback } from 'react'
import {
  getBuilderState,
  useBlockCount,
  useBuilderActions,
  useHistoryAvailability,
} from '../hooks/useBuilder'
import { notify } from '../state/toastStore'
import { bottomRow } from '../utils/helpers'
import { downloadLayout } from '../utils/serialize'
import { generateStressBlocks } from '../utils/stressTest'
import { BoltIcon, ExportIcon, ImportIcon, RedoIcon, TrashIcon, UndoIcon } from './icons'
import { SaveIndicator } from './SaveIndicator'
import styles from './Toolbar.module.css'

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
    <header className={styles.toolbar}>
      <div className={styles.brand}>
        <span className={styles.logo} aria-hidden="true" />
        <h1 className={styles.title}>DnD Builder</h1>
      </div>

      <div className={styles.group} role="toolbar" aria-label="Layout actions">
        <button
          type="button"
          className="icon-button"
          onClick={undo}
          disabled={!editing || !canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <UndoIcon />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={redo}
          disabled={!editing || !canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
        >
          <RedoIcon />
        </button>
        <span className={styles.divider} aria-hidden="true" />
        <button type="button" className="button" onClick={onImport} disabled={!editing}>
          <ImportIcon />
          <span className={styles.label}>Import</span>
        </button>
        <button type="button" className="button" onClick={handleExport} disabled={count === 0}>
          <ExportIcon />
          <span className={styles.label}>Export</span>
        </button>
        <button
          type="button"
          className="button"
          onClick={handleClear}
          disabled={!editing || count === 0}
        >
          <TrashIcon />
          <span className={styles.label}>Clear</span>
        </button>
        <button
          type="button"
          className="button"
          onClick={handleStress}
          disabled={!editing}
          title={`Add ${STRESS_COUNT} blocks to test performance`}
        >
          <BoltIcon />
          <span className={styles.label}>+{STRESS_COUNT}</span>
        </button>
      </div>

      <div className={styles.group}>
        {!editing && (
          <fieldset className={styles.segmented}>
            <legend className="sr-only">Preview width</legend>
            {DEVICES.map((d) => (
              <button
                key={d.value}
                type="button"
                aria-pressed={device === d.value}
                className={styles.segment}
                onClick={() => onDeviceChange(d.value)}
              >
                {d.label}
              </button>
            ))}
          </fieldset>
        )}
        <fieldset className={styles.segmented}>
          <legend className="sr-only">Mode</legend>
          {(['edit', 'preview'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              className={styles.segment}
              onClick={() => onModeChange(m)}
            >
              {m === 'edit' ? 'Edit' : 'Preview'}
            </button>
          ))}
        </fieldset>
        <SaveIndicator />
      </div>
    </header>
  )
})
