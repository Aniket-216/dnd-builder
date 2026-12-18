import type { ReactNode } from 'react'
import styles from './fields.module.css'

interface FieldProps {
  id: string
  label: string
  error?: string | null
  hint?: string
  children: ReactNode
}

/** Label, control and error/hint message for one form field. */
export function Field({ id, label, error, hint, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-message`} className={styles.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-message`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}
