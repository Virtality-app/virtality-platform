import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameTransport } from './game-transport'

afterEach(cleanup)

function setup(props: Partial<ComponentProps<typeof GameTransport>>) {
  const onLoad = vi.fn()
  const onUnload = vi.fn()
  render(
    <GameTransport
      status='idle'
      loadEnabled
      onLoad={onLoad}
      onUnload={onUnload}
      {...props}
    />,
  )
  return { onLoad, onUnload }
}

describe('GameTransport', () => {
  it('loads when enabled', () => {
    const { onLoad } = setup({})
    fireEvent.click(screen.getByRole('button', { name: 'Load game' }))
    expect(onLoad).toHaveBeenCalledTimes(1)
  })

  it('disables Load and says why', () => {
    const { onLoad } = setup({
      loadEnabled: false,
      loadBlockedReason: 'Select a game to load.',
    })
    const button = screen.getByRole('button', { name: 'Load game' })
    expect(button).toBeDisabled()
    expect(screen.getByText('Select a game to load.')).toBeInTheDocument()
    fireEvent.click(button)
    expect(onLoad).not.toHaveBeenCalled()
  })

  it.each(['loading', 'loaded'] as const)(
    'offers Unload while %s',
    (status) => {
      const { onUnload } = setup({ status })
      fireEvent.click(screen.getByRole('button', { name: 'Unload game' }))
      expect(onUnload).toHaveBeenCalledTimes(1)
    },
  )

  it('has no end-run control and disables the button while unloading', () => {
    setup({ status: 'unloading' })
    expect(screen.getByRole('button', { name: 'Unloading…' })).toBeDisabled()
    expect(screen.queryByText(/end run/i)).not.toBeInTheDocument()
  })
})
