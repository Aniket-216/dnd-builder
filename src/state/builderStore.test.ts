import { HISTORY_COALESCE_MS } from '../config/limits'
import { useBuilderStore } from './builderStore'

const store = () => useBuilderStore.getState()
const actions = () => store().actions

describe('builder store', () => {
  it('adds a block below existing ones and selects it', () => {
    const a = actions().addBlock('text')
    const b = actions().addBlock('button')
    expect(store().doc.order).toEqual([a, b])
    expect(store().doc.blocks.get(b)?.y).toBe(store().doc.blocks.get(a)?.h)
    expect(store().selectedId).toBe(b)
  })

  it('updates only the changed block and keeps the others by reference', () => {
    const a = actions().addBlock('text')
    const b = actions().addBlock('text')
    const before = store().doc
    actions().moveBlockBy(a, 2, 1)
    const after = store().doc
    expect(after).not.toBe(before)
    expect(after.blocks.get(a)).not.toBe(before.blocks.get(a))
    expect(after.blocks.get(b)).toBe(before.blocks.get(b))
    expect(after.order).toBe(before.order)
  })

  it('clamps moves and sizes to the canvas', () => {
    const id = actions().addBlock('text', { x: 0, y: 0 })
    actions().moveBlockBy(id, -5, -5)
    actions().setGeometry(id, { w: 50 })
    expect(store().doc.blocks.get(id)).toMatchObject({ x: 0, y: 0, w: 12 })
  })

  it('ignores invalid or unsafe property values', () => {
    const id = actions().addBlock('button')
    const before = store().doc
    actions().updateProps(id, { href: 'javascript:alert(1)' })
    actions().updateProps(id, { background: 'url(https://evil.example)' })
    actions().updateProps(id, { label: 42 })
    expect(store().doc).toBe(before)
  })

  it('does not record a no-op change in history', () => {
    const id = actions().addBlock('text')
    const pastLength = store().past.length
    actions().moveBlockBy(id, 0, 0)
    actions().updateProps(id, { text: 'Your text here' })
    expect(store().past).toHaveLength(pastLength)
  })

  it('undoes and redoes, and redo history is cleared by a new change', () => {
    const id = actions().addBlock('text')
    actions().moveBlockBy(id, 3, 0)
    actions().undo()
    expect(store().doc.blocks.get(id)?.x).toBe(0)
    actions().redo()
    expect(store().doc.blocks.get(id)?.x).toBe(3)
    actions().undo()
    actions().moveBlockBy(id, 1, 0)
    expect(store().future).toHaveLength(0)
  })

  it('merges rapid edits to the same field into one undo step', () => {
    vi.useFakeTimers()
    try {
      const id = actions().addBlock('text')
      const pastLength = store().past.length
      for (const text of ['H', 'He', 'Hel', 'Hell', 'Hello']) actions().updateProps(id, { text })
      expect(store().past).toHaveLength(pastLength + 1)
      vi.advanceTimersByTime(HISTORY_COALESCE_MS + 1)
      actions().updateProps(id, { text: 'Hello!' })
      expect(store().past).toHaveLength(pastLength + 2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('clears the selection when the selected block disappears', () => {
    const id = actions().addBlock('text')
    actions().removeBlock(id)
    expect(store().selectedId).toBeNull()
    actions().undo()
    expect(store().doc.blocks.has(id)).toBe(true)
  })

  it('duplicates above the original and reorders the stack', () => {
    const a = actions().addBlock('text')
    const b = actions().addBlock('text')
    actions().duplicateBlock(a)
    const copy = store().selectedId as string
    expect(store().doc.order).toEqual([a, copy, b])
    actions().bringToFront(a)
    expect(store().doc.order).toEqual([copy, b, a])
    actions().sendToBack(a)
    expect(store().doc.order[0]).toBe(a)
  })
})
