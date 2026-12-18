import { useEffect, useState } from 'react'
import { AUTOSAVE_DELAY_MS } from '../config/limits'
import { useBuilderStore } from '../state/builderStore'
import { saveLayout } from '../utils/storage'

export type SaveStatus = 'saved' | 'saving' | 'error'

/**
 * Saves the layout to localStorage a short moment after it stops changing, and
 * returns the save status. It subscribes to the store outside React, so the
 * layout changing re-renders only the component that shows the status, and
 * only when the status itself changes.
 */
export function useAutosave(): SaveStatus {
  const [status, setStatus] = useState<SaveStatus>('saved')

  useEffect(() => {
    let timer: number | undefined

    const flush = () => {
      if (timer === undefined) return
      window.clearTimeout(timer)
      timer = undefined
      setStatus(saveLayout(useBuilderStore.getState().doc) ? 'saved' : 'error')
    }

    const unsubscribe = useBuilderStore.subscribe((state, previous) => {
      if (state.doc === previous.doc) return
      setStatus('saving')
      window.clearTimeout(timer)
      timer = window.setTimeout(flush, AUTOSAVE_DELAY_MS)
    })

    // Save immediately if the tab is closed during the debounce window.
    window.addEventListener('pagehide', flush)
    return () => {
      unsubscribe()
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  return status
}
