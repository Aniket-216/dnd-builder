import { type SaveStatus, useAutosave } from '../hooks/useAutosave'
import styles from './Toolbar.module.css'

const LABELS: Record<SaveStatus, string> = {
  saved: 'Saved locally',
  saving: 'Saving…',
  error: "Couldn't save. Export to keep your work",
}

/**
 * Runs autosave and shows its status. Kept in its own component so status
 * changes re-render only this badge.
 */
export function SaveIndicator() {
  const status = useAutosave()
  return (
    <output className={`${styles.status} ${styles[status]}`} aria-live="polite">
      <span className={styles.dot} aria-hidden="true" />
      {LABELS[status]}
    </output>
  )
}
