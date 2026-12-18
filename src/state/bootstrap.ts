import { loadSavedLayout } from '../utils/storage'
import { useBuilderStore } from './builderStore'

/**
 * Restores the saved layout before the first render (no empty-canvas flash).
 * Returns a message for the user when saved data had to be ignored.
 */
export function restoreSavedLayout(): string | null {
  const result = loadSavedLayout()
  if (!result) return null
  if (!result.ok) return "Your saved layout couldn't be read, so the canvas starts empty."
  useBuilderStore.getState().actions.hydrate(result.doc)
  return result.warnings.length > 0 ? 'Some saved blocks were invalid and have been removed.' : null
}
