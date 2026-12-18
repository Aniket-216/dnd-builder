import { STORAGE_KEY } from '../config/limits'
import type { LayoutDoc } from '../types/block'
import { parseLayoutJson, serializeLayout } from './serialize'
import type { ValidationResult } from './validate'

/**
 * localStorage persistence. What comes back from storage is treated as
 * untrusted (another tab, an extension or a user could have edited it) and
 * goes through the same validation as an import.
 */

/** Returns null when nothing is saved. */
export function loadSavedLayout(): ValidationResult | null {
  let text: string | null
  try {
    text = localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
  return text === null ? null : parseLayoutJson(text)
}

export function saveLayout(doc: LayoutDoc): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, serializeLayout(doc))
    return true
  } catch {
    // Quota exceeded or storage disabled (private mode).
    return false
  }
}
