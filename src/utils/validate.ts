import { isBlockType, isPlainObject, sanitizeProps } from '../blocks/definitions'
import { MAX_BLOCKS } from '../config/limits'
import type { Block, LayoutDoc } from '../types/block'
import { clampGeometry, ID_PATTERN } from './helpers'

export type ValidationResult =
  { ok: true; doc: LayoutDoc; warnings: string[] } | { ok: false; error: string }

const MAX_REPORTED_WARNINGS = 5

function readNumber(raw: Record<string, unknown>, key: string): number | undefined {
  const value = raw[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function validateBlock(raw: unknown, seenIds: { has(id: string): boolean }): Block | string {
  if (!isPlainObject(raw)) return 'not an object'
  const { id, type } = raw
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) return 'invalid id'
  if (seenIds.has(id)) return `duplicate id "${id}"`
  if (!isBlockType(type)) return 'unknown block type'

  const x = readNumber(raw, 'x')
  const y = readNumber(raw, 'y')
  const w = readNumber(raw, 'w')
  const h = readNumber(raw, 'h')
  if (x === undefined || y === undefined || w === undefined || h === undefined) {
    return 'invalid position or size'
  }

  const props = sanitizeProps(type, raw.props)
  if (!props) return 'invalid or unsafe properties'

  // Out-of-bounds positions are pulled back onto the canvas rather than rejected.
  return { id, type, ...clampGeometry({ x, y, w, h }), props } as Block
}

/**
 * Validates untrusted layout data (an import, a paste or localStorage).
 * Nothing from the input is used directly: every accepted block is rebuilt
 * from whitelisted, sanitised fields, so unknown keys, prototype tricks or
 * unsafe URLs and styles never reach the state.
 *
 * A wrong file shape rejects the import. A single bad block is skipped and
 * reported as a warning.
 */
export function validateLayout(input: unknown): ValidationResult {
  if (!isPlainObject(input)) return { ok: false, error: 'The layout must be a JSON object.' }
  if (input.app !== 'dnd-builder') {
    return { ok: false, error: 'This file is not a DnD Builder layout.' }
  }
  if (input.version !== 1) return { ok: false, error: 'Unsupported layout version.' }
  if (!Array.isArray(input.blocks)) return { ok: false, error: 'The layout has no blocks list.' }
  if (input.blocks.length > MAX_BLOCKS) {
    return { ok: false, error: `Too many blocks (maximum ${MAX_BLOCKS}).` }
  }

  const blocks = new Map<string, Block>()
  const order: string[] = []
  const problems: string[] = []

  input.blocks.forEach((raw, index) => {
    const result = validateBlock(raw, blocks)
    if (typeof result === 'string') {
      problems.push(`Block ${index + 1} skipped: ${result}.`)
      return
    }
    blocks.set(result.id, result)
    order.push(result.id)
  })

  const warnings = problems.slice(0, MAX_REPORTED_WARNINGS)
  if (problems.length > MAX_REPORTED_WARNINGS) {
    warnings.push(`…and ${problems.length - MAX_REPORTED_WARNINGS} more.`)
  }
  return { ok: true, doc: { blocks, order }, warnings }
}
