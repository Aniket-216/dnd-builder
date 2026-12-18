import { useId } from 'react'
import { Field } from './Field'
import styles from './fields.module.css'

interface TextFieldProps {
  label: string
  value: string
  maxLength: number
  multiline?: boolean
  placeholder?: string
  onChange: (value: string) => void
}

/** Plain text, applied live. Sanitised by the store, rendered as escaped text. */
export function TextField({
  label,
  value,
  maxLength,
  multiline,
  placeholder,
  onChange,
}: TextFieldProps) {
  const id = useId()
  const common = {
    id,
    className: styles.input,
    value,
    maxLength,
    placeholder,
    spellCheck: true,
  }
  return (
    <Field id={id} label={label}>
      {multiline ? (
        <textarea {...common} rows={4} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type="text" onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  )
}
