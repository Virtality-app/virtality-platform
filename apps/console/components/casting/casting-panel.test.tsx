import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CASTING_LOAD_TIMEOUT_MS } from '@/lib/patient-dashboard-casting-panel'
import { CastingPanel } from './casting-panel'

const timeoutTitle = 'Casting is taking longer than expected'

function renderPanel(onRetry = vi.fn()) {
  render(
    <CastingPanel
      connected
      status='requesting'
      videoRef={{ current: null }}
      onRetry={onRetry}
    />,
  )
  return onRetry
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('CastingPanel', () => {
  it('offers Retry in place of Start and Stop casting', () => {
    const onRetry = renderPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: /casting/i })).toBeNull()
  })

  it('disables Retry until the headset is connected', () => {
    render(
      <CastingPanel
        connected={false}
        status='idle'
        videoRef={{ current: null }}
        onRetry={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Retry' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  // The stream stays loading through a retry, so the retry has to give it a
  // fresh window or the prompt never closes.
  it('closes the slow-stream prompt on Retry and waits a full window again', () => {
    const onRetry = renderPanel()
    act(() => void vi.advanceTimersByTime(CASTING_LOAD_TIMEOUT_MS))
    const prompt = screen.getByRole('dialog', { name: timeoutTitle })

    fireEvent.click(within(prompt).getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog', { name: timeoutTitle })).toBeNull()
    act(() => void vi.advanceTimersByTime(CASTING_LOAD_TIMEOUT_MS - 1))
    expect(screen.queryByRole('dialog', { name: timeoutTitle })).toBeNull()
    act(() => void vi.advanceTimersByTime(1))
    expect(screen.getByRole('dialog', { name: timeoutTitle })).toBeTruthy()
  })
})
