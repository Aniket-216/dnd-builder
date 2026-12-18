import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { MAX_IMPORT_BYTES } from '../config/limits'
import { useBuilderActions } from '../hooks/useBuilder'
import { notify } from '../state/toastStore'
import { parseLayoutJson } from '../utils/serialize'
import styles from './ImportDialog.module.css'
import { CloseIcon } from './icons'

type Source = 'file' | 'paste'

interface ImportDialogProps {
  onClose: () => void
}

/** Lets the event loop paint the loading state before parsing a large file. */
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 0))

/**
 * Imports a layout from a file or pasted JSON. The input is untrusted: it is
 * size-checked, parsed and validated, and the layout is replaced only if it
 * passes (as one undoable step).
 */
export function ImportDialog({ onClose }: ImportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { loadDoc } = useBuilderActions()
  const [source, setSource] = useState<Source>('file')
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ids = { title: useId(), file: useId(), paste: useId(), error: useId() }

  useEffect(() => {
    const dialog = dialogRef.current
    // Native modal dialog: focus trap, Escape and inert background for free.
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (source === 'file' && !file) {
      setError('Choose a .json file first.')
      return
    }
    if (source === 'file' && file && file.size > MAX_IMPORT_BYTES) {
      setError('That file is too large to import (maximum 2 MB).')
      return
    }
    setLoading(true)
    try {
      const raw = source === 'file' && file ? await file.text() : text
      await nextFrame()
      const result = parseLayoutJson(raw)
      if (!result.ok) {
        setError(result.error)
        return
      }
      loadDoc(result.doc)
      const count = result.doc.order.length
      notify({
        tone: result.warnings.length > 0 ? 'info' : 'success',
        message:
          `Imported ${count} block${count === 1 ? '' : 's'}.` +
          (result.warnings.length > 0 ? ` ${result.warnings.join(' ')}` : ''),
      })
      onClose()
    } catch {
      setError("The file couldn't be read.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={ids.title} onClose={onClose}>
      <form className={styles.form} onSubmit={handleSubmit} aria-busy={loading}>
        <header className={styles.header}>
          <h2 id={ids.title} className={styles.title}>
            Import layout
          </h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>

        <fieldset className={styles.tabs}>
          <legend className="sr-only">Import from</legend>
          {(['file', 'paste'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={source === s}
              className={styles.tab}
              onClick={() => {
                setSource(s)
                setError(null)
              }}
            >
              {s === 'file' ? 'Upload file' : 'Paste JSON'}
            </button>
          ))}
        </fieldset>

        {source === 'file' ? (
          <div className={styles.body}>
            <label htmlFor={ids.file} className={styles.label}>
              Layout file (.json)
            </label>
            <input
              id={ids.file}
              type="file"
              accept="application/json,.json"
              className={styles.file}
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null)
                setError(null)
              }}
            />
          </div>
        ) : (
          <div className={styles.body}>
            <label htmlFor={ids.paste} className={styles.label}>
              Layout JSON
            </label>
            <textarea
              id={ids.paste}
              className={styles.textarea}
              value={text}
              spellCheck={false}
              placeholder='{ "app": "dnd-builder", "version": 1, "blocks": [] }'
              onChange={(e) => {
                setText(e.target.value)
                setError(null)
              }}
            />
          </div>
        )}

        <p className={styles.note}>Importing replaces the current layout. You can undo it.</p>

        {error && (
          <p id={ids.error} className={styles.error} role="alert">
            {error}
          </p>
        )}

        <footer className={styles.footer}>
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={loading}>
            {loading && <span className="spinner" aria-hidden="true" />}
            {loading ? 'Importing…' : 'Import'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
