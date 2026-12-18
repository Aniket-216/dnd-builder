import { sanitizeProps } from '../blocks/definitions'
import { MAX_IMPORT_BYTES } from '../config/limits'
import type { Block, LayoutDoc, LayoutFile } from '../types/block'
import { type ValidationResult, validateLayout } from './validate'

/**
 * Builds the export from whitelisted fields only. Props go through the
 * sanitiser again, so even a value that somehow reached the state unsafely is
 * never written out.
 */
export function toLayoutFile(doc: LayoutDoc): LayoutFile {
  const blocks: Block[] = []
  for (const id of doc.order) {
    const block = doc.blocks.get(id)
    if (!block) continue
    const props = sanitizeProps(block.type, block.props)
    if (!props) continue
    const { x, y, w, h, type } = block
    blocks.push({ id, type, x, y, w, h, props } as Block)
  }
  return { app: 'dnd-builder', version: 1, blocks }
}

export function serializeLayout(doc: LayoutDoc): string {
  return JSON.stringify(toLayoutFile(doc), null, 2)
}

/** Parses and validates untrusted JSON text. Never throws. */
export function parseLayoutJson(text: string): ValidationResult {
  if (text.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'The layout is too large to import.' }
  }
  if (text.trim() === '') return { ok: false, error: 'Paste or choose a layout first.' }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This is not valid JSON.' }
  }
  return validateLayout(data)
}

export function downloadLayout(doc: LayoutDoc, filename = 'layout.json'): void {
  const blob = new Blob([serializeLayout(doc)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
