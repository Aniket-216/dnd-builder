import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field } from './Field'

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
  const common = { id, value, maxLength, placeholder, spellCheck: true }
  return (
    <Field id={id} label={label}>
      {multiline ? (
        <Textarea {...common} rows={4} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input {...common} type="text" onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  )
}
