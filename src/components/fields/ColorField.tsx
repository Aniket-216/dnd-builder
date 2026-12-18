import { useId } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Field } from './Field'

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
  const noneId = useId()
  const transparent = value === 'transparent'
  return (
    <Field id={id} label={label}>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          className="h-8 w-10 cursor-pointer rounded-md border border-input bg-background p-0.5 shadow-xs focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
          value={transparent ? FALLBACK : value}
          disabled={transparent}
          onChange={(e) => onChange(e.target.value)}
        />
        <code className="min-w-16 font-mono text-xs text-muted-foreground">
          {transparent ? 'none' : value}
        </code>
        {allowTransparent && (
          <div className="ml-auto flex items-center gap-1.5">
            <Checkbox
              id={noneId}
              checked={transparent}
              onCheckedChange={(checked) => onChange(checked === true ? 'transparent' : FALLBACK)}
            />
            <Label htmlFor={noneId} className="text-[13px] font-normal">
              None
            </Label>
          </div>
        )}
      </div>
    </Field>
  )
}
