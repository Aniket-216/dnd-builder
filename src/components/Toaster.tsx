import { useEffect } from 'react'
import { type Toast, useToastStore } from '../state/toastStore'
import { CloseIcon } from './icons'
import styles from './Toaster.module.css'

const TOAST_DURATION_MS = 5000

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((s) => s.dismiss)

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), TOAST_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [dismiss, toast.id])

  return (
    <li className={`${styles.toast} ${styles[toast.tone]}`}>
      <span className={styles.message}>{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            toast.action?.onAction()
            dismiss(toast.id)
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        className={styles.close}
        aria-label="Dismiss notification"
        onClick={() => dismiss(toast.id)}
      >
        <CloseIcon />
      </button>
    </li>
  )
}

/** Notifications (import results, errors, undo prompts), announced politely. */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts)
  return (
    <section className={styles.region} aria-live="polite" aria-label="Notifications">
      <ul className={styles.list}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </ul>
    </section>
  )
}
