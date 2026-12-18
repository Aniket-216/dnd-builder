import { createBlock } from '../blocks/definitions'
import { GRID_COLUMNS, MAX_BLOCKS } from '../config/limits'
import { addBlocks, emptyDoc } from '../state/layoutOps'
import { parseLayoutJson, serializeLayout, toLayoutFile } from './serialize'
import { validateLayout } from './validate'

const file = (blocks: unknown[]) => ({ app: 'dnd-builder', version: 1, blocks })
const textBlock = (overrides: Record<string, unknown> = {}) => ({
  id: 'b-1',
  type: 'text',
  x: 0,
  y: 0,
  w: 4,
  h: 2,
  props: { text: 'Hello' },
  ...overrides,
})

describe('validateLayout', () => {
  it.each([
    [null, 'must be a JSON object'],
    [[], 'must be a JSON object'],
    [{ app: 'other', version: 1, blocks: [] }, 'not a DnD Builder layout'],
    [{ app: 'dnd-builder', version: 2, blocks: [] }, 'Unsupported layout version'],
    [{ app: 'dnd-builder', version: 1, blocks: {} }, 'no blocks list'],
  ])('rejects a wrong file shape: %j', (input, message) => {
    const result = validateLayout(input)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain(message)
  })

  it('rejects files with too many blocks', () => {
    const result = validateLayout(file(Array.from({ length: MAX_BLOCKS + 1 }, () => ({}))))
    expect(result.ok).toBe(false)
  })

  it('skips invalid blocks and keeps valid ones, with warnings', () => {
    const result = validateLayout(
      file([
        textBlock(),
        textBlock({ id: 'b-1' }), // duplicate id
        textBlock({ id: '__proto__' }),
        textBlock({ id: 'b-3', type: 'script' }),
        textBlock({ id: 'b-4', x: 'zero' }),
        {
          id: 'b-5',
          type: 'button',
          x: 0,
          y: 0,
          w: 3,
          h: 3,
          props: { href: 'javascript:alert(1)' },
        },
        {
          id: 'b-6',
          type: 'text',
          x: 0,
          y: 0,
          w: 3,
          h: 3,
          props: { color: 'red;background:url(x)' },
        },
      ]),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.doc.order).toEqual(['b-1'])
    expect(result.warnings).toHaveLength(6)
  })

  it('pulls out-of-bounds blocks back onto the canvas', () => {
    const result = validateLayout(file([textBlock({ x: 500, y: -20, w: 99 })]))
    if (!result.ok) throw new Error(result.error)
    expect(result.doc.blocks.get('b-1')).toMatchObject({ x: 0, y: 0, w: GRID_COLUMNS })
  })

  it('drops unknown keys and fills missing props with defaults', () => {
    const result = validateLayout(
      file([textBlock({ onClick: 'alert(1)', props: { text: 'Hi', extra: '<script>' } })]),
    )
    if (!result.ok) throw new Error(result.error)
    const block = result.doc.blocks.get('b-1')
    expect(block).not.toHaveProperty('onClick')
    expect(block?.props).not.toHaveProperty('extra')
    expect(block?.props).toMatchObject({ text: 'Hi', fontSize: 18, align: 'left' })
  })

  it('does not let a __proto__ key pollute prototypes', () => {
    parseLayoutJson(
      '{"app":"dnd-builder","version":1,"blocks":[{"id":"b-1","type":"text","x":0,"y":0,"w":1,"h":1,"props":{"__proto__":{"polluted":true}}}],"__proto__":{"polluted":true}}',
    )
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })
})

describe('serialisation', () => {
  it('round-trips a layout exactly', () => {
    const doc = addBlocks(emptyDoc, [
      createBlock('text', 'b-a', { x: 1, y: 2 }),
      createBlock('button', 'b-b', { x: 5, y: 9 }),
      createBlock('image', 'b-c', { x: 0, y: 20 }),
      createBlock('container', 'b-d', { x: 0, y: 30 }),
    ])
    const result = parseLayoutJson(serializeLayout(doc))
    if (!result.ok) throw new Error(result.error)
    expect(result.warnings).toEqual([])
    expect(result.doc.order).toEqual(doc.order)
    expect([...result.doc.blocks.values()]).toEqual([...doc.blocks.values()])
  })

  it('exports only whitelisted layout data', () => {
    const block = { ...createBlock('text', 'b-a', { x: 0, y: 0 }), secret: 'token' }
    const doc = { blocks: new Map([['b-a', block]]), order: ['b-a'] }
    const exported = toLayoutFile(doc as never)
    expect(Object.keys(exported.blocks[0]).sort()).toEqual([
      'h',
      'id',
      'props',
      'type',
      'w',
      'x',
      'y',
    ])
  })

  it('reports invalid JSON and oversized input without throwing', () => {
    expect(parseLayoutJson('{oops')).toEqual({ ok: false, error: 'This is not valid JSON.' })
    expect(parseLayoutJson('x'.repeat(3 * 1024 * 1024)).ok).toBe(false)
  })
})
