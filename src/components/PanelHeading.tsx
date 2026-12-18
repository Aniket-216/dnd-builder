import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Small uppercase heading used at the top of each side panel. */
export function PanelHeading({ className, ...props }: ComponentProps<'h2'>) {
  return (
    <h2
      className={cn(
        'mb-3 text-xs font-bold tracking-wider text-muted-foreground uppercase',
        className,
      )}
      {...props}
    />
  )
}
