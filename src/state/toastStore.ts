import { create } from 'zustand'

export type ToastTone = 'info' | 'success' | 'error'

export interface Toast {
  id: number
  message: string
  tone: ToastTone
  action?: { label: string; onAction: () => void }
}

interface ToastStore {
  toasts: Toast[]
  dismiss: (id: number) => void
}

let nextId = 1
const MAX_TOASTS = 4

export const useToastStore = create<ToastStore>()((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

/** Shows a notification. Callable from anywhere, not only components. */
export function notify(toast: Omit<Toast, 'id'>): void {
  const id = nextId++
  useToastStore.setState((s) => ({ toasts: [...s.toasts, { ...toast, id }].slice(-MAX_TOASTS) }))
}
