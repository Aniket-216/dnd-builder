import { useEffect } from 'react'
import { useBuilderStore } from '../state/builderStore'

function shouldIgnore(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.altKey) return true
  const target = event.target
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return true
  // Lists with their own keyboard handling (layers sorting) and modal dialogs.
  return target.closest('[data-own-shortcuts], dialog[open]') !== null
}

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/**
 * Editor shortcuts: undo/redo, delete, duplicate, deselect and arrow-key
 * nudging (Shift moves 4 cells). Typing in form fields keeps the browser's own
 * behaviour. Reads the store on demand, so it never causes re-renders.
 */
export function useKeyboardShortcuts(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnore(event)) return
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
      if (selectedId === null) return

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
