import { useId, useState } from 'react'
import { sanitizeUrl } from '../../utils/sanitize'
import { Field } from './Field'
import styles from './fields.module.css'

interface UrlFieldProps {
  label: string
  value: string
  placeholder?: string
  onChange: (value: string) => void
}

/**
 * URL input that only commits safe absolute http(s) URLs, on blur or Enter.
 * `javascript:`, `data:` and other schemes are refused with an inline error
 * and never reach the layout.
 */
export function UrlField({ label, value, placeholder, onChange }: UrlFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const commit = () => {
    if (draft === null) return
    const trimmed = draft.trim()
    if (trimmed === '') {
      onChange('')
    } else {
      const safe = sanitizeUrl(trimmed)
      if (!safe) {
        setError('Enter a full web address starting with https:// or http://')
        return
      }
      onChange(safe)
    }
    setDraft(null)
    setError(null)
  }

  return (
    <Field id={id} label={label} error={error}>
      <input
        id={id}
        className={styles.input}
        type="url"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={draft ?? value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-message` : undefined}
        onChange={(e) => {
          setDraft(e.target.value)
          setError(null)
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
        }}
      />
    </Field>
  )
}
