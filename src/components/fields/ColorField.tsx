import { useId } from 'react'
import { Field } from './Field'
import styles from './fields.module.css'

interface ColorFieldProps {
  label: string
  value: string
  allowTransparent?: boolean
  onChange: (value: string) => void
}

const FALLBACK = '#ffffff'

/** Native colour picker (always yields #rrggbb), plus an optional "none" toggle. */
export function ColorField({ label, value, allowTransparent, onChange }: ColorFieldProps) {
  const id = useId()
  const transparent = value === 'transparent'
  return (
    <Field id={id} label={label}>
      <div className={styles.colorRow}>
        <input
          id={id}
          className={styles.color}
          type="color"
          value={transparent ? FALLBACK : value}
          disabled={transparent}
          onChange={(e) => onChange(e.target.value)}
        />
        <code className={styles.colorValue}>{transparent ? 'none' : value}</code>
        {allowTransparent && (
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={transparent}
              onChange={(e) => onChange(e.target.checked ? 'transparent' : FALLBACK)}
            />
            None
          </label>
        )}
      </div>
    </Field>
  )
}
