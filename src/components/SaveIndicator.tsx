import { type SaveStatus, useAutosave } from '@/hooks/useAutosave'
import { cn } from '@/lib/utils'

const LABELS: Record<SaveStatus, string> = {
  saved: 'Saved locally',
  saving: 'Saving…',
  error: "Couldn't save. Export to keep your work",
}

const DOT: Record<SaveStatus, string> = {
  saved: 'bg-success',
  saving: 'bg-warning',
  error: 'bg-destructive',
}

/**
 * Runs autosave and shows its status. Kept in its own component so status
 * changes re-render only this badge.
 */
export function SaveIndicator() {
  const status = useAutosave()
  return (
    <output
      className={cn(
        'inline-flex min-w-[110px] items-center gap-1.5 text-xs text-muted-foreground',
        status === 'error' && 'text-destructive',
      )}
      aria-live="polite"
    >
      <span className={cn('size-2 rounded-full', DOT[status])} aria-hidden="true" />
      {LABELS[status]}
    </output>
  )
}
