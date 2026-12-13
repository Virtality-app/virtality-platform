import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameTransport } from './game-transport'

afterEach(cleanup)

function setup(props: Partial<ComponentProps<typeof GameTransport>>) {
  const onLoad = vi.fn()
  const onUnload = vi.fn()
  const onPauseToggle = vi.fn()
  render(
    <GameTransport
      status='idle'
      loadEnabled
      onLoad={onLoad}
      onUnload={onUnload}
      onPauseToggle={onPauseToggle}
      {...props}
    />,
  )
  return { onLoad, onUnload, onPauseToggle }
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

  it('offers Pause while a game is loaded, not while it is loading', () => {
    const { onPauseToggle } = setup({ status: 'loaded', pauseEnabled: true })
    fireEvent.click(screen.getByRole('button', { name: 'Pause game' }))
    expect(onPauseToggle).toHaveBeenCalledTimes(1)
    cleanup()

    setup({ status: 'loading', pauseEnabled: true })
    expect(screen.queryByRole('button', { name: 'Pause game' })).toBeNull()
  })

  it('offers Resume when the headset confirmed a pause', () => {
    const { onPauseToggle } = setup({
      status: 'loaded',
      paused: true,
      pauseEnabled: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Resume game' }))
    expect(onPauseToggle).toHaveBeenCalledTimes(1)
  })

  it('disables Pause while a request is unanswered or pausing is not allowed', () => {
    setup({ status: 'loaded', pausePending: true, pauseEnabled: false })
    expect(screen.getByRole('button', { name: 'Pause game' })).toBeDisabled()
    cleanup()

    setup({ status: 'unloading', pauseEnabled: false })
    expect(screen.getByRole('button', { name: 'Pause game' })).toBeDisabled()
  })

  it('has no end-run control and disables the button while unloading', () => {
    setup({ status: 'unloading' })
    expect(screen.getByRole('button', { name: 'Unloading…' })).toBeDisabled()
    expect(screen.queryByText(/end run/i)).not.toBeInTheDocument()
  })
})
