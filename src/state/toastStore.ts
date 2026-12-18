import { toast } from 'sonner'

export type ToastTone = 'info' | 'success' | 'error'

export interface Notification {
  message: string
  tone: ToastTone
  action?: { label: string; onAction: () => void }
}

const show = { info: toast.info, success: toast.success, error: toast.error }

/**
 * Shows a notification (import results, errors, undo prompts) through the
 * shadcn/ui Toaster (sonner). Callable from anywhere, not only components.
 */
export function notify({ message, tone, action }: Notification): void {
  show[tone](message, {
    action: action ? { label: action.label, onClick: action.onAction } : undefined,
  })
}
