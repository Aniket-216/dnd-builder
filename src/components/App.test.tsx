import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useBuilderStore } from '@/state/builderStore'
import App from '../App'

function setup() {
  const user = userEvent.setup()
  render(<App />)
  return { user, canvas: () => screen.getByRole('region', { name: 'Canvas' }) }
}

describe('App', () => {
  it('shows the empty state, then adds a block from the palette', async () => {
    const { user, canvas } = setup()
    expect(screen.getByText('Your canvas is empty')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add Text block' }))
    expect(within(canvas()).getByRole('button', { name: 'Text block' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByText('Your canvas is empty')).not.toBeInTheDocument()
  })

  it('edits the selected block live and renders user text safely', async () => {
    const { user, canvas } = setup()
    await user.click(screen.getByRole('button', { name: 'Add Text block' }))
    const field = screen.getByLabelText('Text')
    await user.clear(field)
    await user.type(field, '<img src=x onerror=alert(1)>')
    const block = within(canvas()).getByRole('button', { name: 'Text block' })
    expect(block).toHaveTextContent('<img src=x onerror=alert(1)>')
    expect(block.querySelector('img')).toBeNull()
  })

  it('refuses a javascript: URL in the link field', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Add Button block' }))
    const field = screen.getByLabelText('Link URL')
    await user.type(field, 'javascript:alert(1){Enter}')
    expect(screen.getByRole('alert')).toHaveTextContent('https://')
    const [block] = useBuilderStore.getState().doc.blocks.values()
    expect(block.type === 'button' && block.props.href).toBe('')
  })

  it('deletes the selected block with the keyboard and undoes it', async () => {
    const { user, canvas } = setup()
    await user.click(screen.getByRole('button', { name: 'Add Image block' }))
    within(canvas()).getByRole('button', { name: 'Image block' }).focus()
    await user.keyboard('{Delete}')
    expect(within(canvas()).queryByRole('button', { name: 'Image block' })).toBeNull()
    await user.keyboard('{Control>}z{/Control}')
    expect(within(canvas()).getByRole('button', { name: 'Image block' })).toBeInTheDocument()
  })

  it('shows an error for malformed JSON and keeps the layout', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Add Text block' }))
    await user.click(screen.getByRole('button', { name: 'Import' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import layout' })
    await user.click(within(dialog).getByRole('tab', { name: 'Paste JSON' }))
    await user.click(within(dialog).getByLabelText('Layout JSON'))
    await user.paste('{"app": "dnd-builder", "version": 1, "blocks": [')
    await user.click(within(dialog).getByRole('button', { name: 'Import' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('not valid JSON')
    expect(useBuilderStore.getState().doc.order).toHaveLength(1)
  })

  it('imports a valid pasted layout', async () => {
    const { user, canvas } = setup()
    await user.click(screen.getByRole('button', { name: 'Import' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import layout' })
    await user.click(within(dialog).getByRole('tab', { name: 'Paste JSON' }))
    await user.click(within(dialog).getByLabelText('Layout JSON'))
    await user.paste(
      JSON.stringify({
        app: 'dnd-builder',
        version: 1,
        blocks: [{ id: 'b-1', type: 'button', x: 0, y: 0, w: 3, h: 3, props: { label: 'Go' } }],
      }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Import' }))
    expect(await within(canvas()).findByRole('button', { name: 'Button block' })).toHaveTextContent(
      'Go',
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('autosaves the layout to localStorage', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      setup()
      act(() => {
        useBuilderStore.getState().actions.addBlock('text')
      })
      expect(screen.getByText('Saving…')).toBeInTheDocument()
      await act(() => vi.advanceTimersByTimeAsync(500))
      expect(screen.getByText('Saved locally')).toBeInTheDocument()
      expect(localStorage.getItem('dnd-builder:layout:v1')).toContain('"type": "text"')
    } finally {
      vi.useRealTimers()
    }
  })
})
