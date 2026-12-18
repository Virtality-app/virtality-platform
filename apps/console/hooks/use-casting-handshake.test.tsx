import { act, cleanup, renderHook } from '@testing-library/react'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CASTING_EVENT } from '@virtality/shared/types'
import type { SocketWithQuery } from '@/types/models'
import { useCastingHandshake } from './use-casting-handshake'

function fakeSocket() {
  const socket = Object.assign(new EventEmitter(), { connected: true })
  const sent: string[] = []
  const emit = socket.emit.bind(socket)
  socket.emit = ((event: string, ...args: unknown[]) => {
    sent.push(event)
    return emit(event, ...args)
  }) as typeof socket.emit
  return { socket: socket as unknown as SocketWithQuery, sent }
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({ iceServers: [{ urls: 'stun:stun.example.com' }] }),
    ),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('useCastingHandshake', () => {
  it('shows the request at once, before the ICE servers load', async () => {
    const { socket, sent } = fakeSocket()
    const { result } = renderHook(() => useCastingHandshake(socket))

    let started!: Promise<void>
    act(() => {
      started = result.current.startCasting()
    })
    expect(result.current.status).toBe('requesting')

    await act(() => started)
    expect(sent).toEqual([CASTING_EVENT.RequestOffer])
  })

  // The headset ignores a request while it is still casting.
  it('restart stops the cast before asking for a new one', async () => {
    const { socket, sent } = fakeSocket()
    const { result } = renderHook(() => useCastingHandshake(socket))

    await act(() => result.current.restartCasting())

    expect(sent).toEqual([
      CASTING_EVENT.StopCasting,
      CASTING_EVENT.RequestOffer,
    ])
    expect(result.current.status).toBe('requesting')
  })

  it('shows an error when the ICE servers do not load', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 500 })),
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { socket, sent } = fakeSocket()
    const { result } = renderHook(() => useCastingHandshake(socket))

    await act(() => result.current.startCasting())

    expect(result.current.status).toBe('error')
    expect(sent).toEqual([])
  })
})
