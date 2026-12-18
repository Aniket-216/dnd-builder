import { render, screen } from '@testing-library/react'

describe('test setup', () => {
  it('renders React components in jsdom', () => {
    render(<p>ready</p>)
    expect(screen.getByText('ready')).toBeInTheDocument()
  })
})
