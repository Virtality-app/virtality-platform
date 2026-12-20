import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameTransport } from './game-transport'
import type { GameScanAction } from './game-scan-button'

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

  it('disables Load and points to the line that says why', () => {
    const { onLoad } = setup({ loadEnabled: false, loadHintId: 'why' })
    const button = screen.getByRole('button', { name: 'Load game' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-describedby', 'why')
    fireEvent.click(button)
    expect(onLoad).not.toHaveBeenCalled()
  })

  it('says it is checking the room instead of Load while the headset answers', () => {
    render(
      <GameTransport
        status='idle'
        loadEnabled
        checking
        onLoad={vi.fn()}
        onUnload={vi.fn()}
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Checking room…' }),
    ).toBeDisabled()
  })

  describe('while the chosen game waits for a room scan', () => {
    const scan = (over: Partial<GameScanAction> = {}): GameScanAction => ({
      starting: false,
      scanning: false,
      disabled: false,
      onScan: vi.fn(),
      ...over,
    })

    it('offers Scan room in place of Load', () => {
      const action = scan()
      setup({ loadEnabled: false, scan: action })
      expect(screen.queryByRole('button', { name: 'Load game' })).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Scan room' }))
      expect(action.onScan).toHaveBeenCalledTimes(1)
    })

    it('shows the scan going on in the headset', () => {
      setup({ loadEnabled: false, scan: scan({ scanning: true }) })
      expect(screen.getByRole('button', { name: 'Scanning…' })).toBeDisabled()
    })

    it('disables Scan room while the headset has not answered', () => {
      setup({ loadEnabled: false, scan: scan({ starting: true }) })
      expect(screen.getByRole('button', { name: 'Scan room' })).toBeDisabled()
    })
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
