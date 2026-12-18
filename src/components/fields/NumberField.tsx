import { useId, useState } from 'react'
import { clamp } from '../../utils/helpers'
import { Field } from './Field'
import styles from './fields.module.css'

interface NumberFieldProps {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (value: number) => void
}

/**
 * Whole-number input. Keeps a local draft while typing, so a half-typed or
 * empty value isn't written to the layout; valid values apply live and the
 * draft is clamped to range on blur.
 */
export function NumberField({ label, value, min, max, unit, onChange }: NumberFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)

  const parse = (raw: string) => {
    const n = Number(raw)
    return raw.trim() !== '' && Number.isFinite(n) ? Math.round(n) : undefined
  }

  return (
    <Field id={id} label={unit ? `${label} (${unit})` : label}>
      <input
        id={id}
        className={styles.input}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={draft ?? String(value)}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = parse(e.target.value)
          if (n !== undefined && n >= min && n <= max) onChange(n)
        }}
        onBlur={() => {
          if (draft === null) return
          const n = parse(draft)
          if (n !== undefined) onChange(clamp(n, min, max))
          setDraft(null)
        }}
      />
    </Field>
  )
}
