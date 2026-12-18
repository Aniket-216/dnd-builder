import { useEffect } from 'react'
import { useBuilderStore } from '../state/builderStore'

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/**
 * Block shortcuts (arrows, Delete, Esc) act only when focus is on the page
 * itself or on the canvas. Menus, tabs, toggle groups and the layers list use
 * the same keys for their own navigation.
 */
function isCanvasFocus(target: EventTarget | null): boolean {
  if (target === document.body || target === document.documentElement) return true
  return target instanceof Element && target.closest('[data-canvas]') !== null
}

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/**
 * Editor shortcuts: undo/redo anywhere outside text fields, plus delete,
 * duplicate, deselect and arrow-key nudging (Shift moves 4 cells) while the
 * canvas has focus. Reads the store on demand, so it never causes re-renders.
 */
export function useKeyboardShortcuts(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || isEditable(event.target)) return
      // Modal dialogs (import) keep every key to themselves.
      if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return
      const { selectedId, actions } = useBuilderStore.getState()
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()

      if (mod && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) actions.redo()
        else actions.undo()
        return
      }
      if (mod && key === 'y') {
        event.preventDefault()
        actions.redo()
        return
      }
      if (selectedId === null || !isCanvasFocus(event.target)) return

      if (mod && key === 'd') {
        event.preventDefault()
        actions.duplicateBlock(selectedId)
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        actions.removeBlock(selectedId)
      } else if (event.key === 'Escape') {
        actions.select(null)
      } else if (!mod && event.key in ARROWS) {
        event.preventDefault()
        const [dx, dy] = ARROWS[event.key]
        const step = event.shiftKey ? 4 : 1
        actions.moveBlockBy(selectedId, dx * step, dy * step)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled])
}
