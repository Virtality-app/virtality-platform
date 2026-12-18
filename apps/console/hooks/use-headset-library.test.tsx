import { act, cleanup, renderHook } from '@testing-library/react'
import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ROOM_EVENT, VIDEO_EVENT } from '@virtality/shared/types'
import type { VRDevice } from '@/types/models'
import { useHeadsetLibrary } from './use-headset-library'

const mirrorReport = {
  reportedAt: '2026-12-15T09:00:00.000Z',
  freeBytes: 1_000,
  videos: [
    {
      videoId: 'lake',
      status: 'ready' as const,
      bytesDownloaded: null,
      sizeBytes: null,
      reason: null,
    },
    {
      videoId: 'trail',
      status: 'requested' as const,
      bytesDownloaded: null,
      sizeBytes: null,
      reason: null,
    },
  ],
}

vi.mock('@virtality/react-query', () => ({
  useDeviceVideosForUser: () => ({
    data: {
      devices: [{ id: 'device-1', deviceId: 'room-1', report: mirrorReport }],
    },
  }),
}))
vi.mock('@/hooks/use-socket-connection', () => ({
  default: () => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    connectionState: 'connected',
    connectionError: null,
  }),
}))
const mirrorWriter = {
  onLibraryState: vi.fn(),
  onRequested: vi.fn(),
  onAck: vi.fn(),
  onProgress: vi.fn(),
  onComplete: vi.fn(),
  onFailed: vi.fn(),
  onPaused: vi.fn(),
  onRemoved: vi.fn(),
}
vi.mock('@/hooks/use-headset-library-mirror', () => ({
  useHeadsetLibraryMirror: () => mirrorWriter,
}))
vi.mock('@/lib/notify', () => ({
  notify: { error: vi.fn(), success: vi.fn() },
}))
vi.mock('@/lib/analytics-contract', () => ({ trackAnalyticsEvent: vi.fn() }))

function setup() {
  const socket = Object.assign(new EventEmitter(), { connected: true })
  const video = {
    LibraryStateRequest: vi.fn(),
    DownloadStart: vi.fn(),
    DownloadPause: vi.fn(),
    DownloadCancel: vi.fn(),
    Delete: vi.fn(),
  }
  const device = {
    data: { id: 'device-1', deviceId: 'room-1' },
    socket,
    events: { video },
    mutations: { setDeviceRoomCode: vi.fn() },
  } as unknown as VRDevice
  const hook = renderHook(() =>
    useHeadsetLibrary(device, { autoConnect: false }),
  )
  const emit = (event: string, payload?: unknown) =>
    act(
      () =>
        void socket.emit(
          event,
          typeof payload === 'string' ? payload : JSON.stringify(payload),
        ),
    )
  return { socket, video, emit, ...hook }
}

const statuses = (
  snapshot: { videos: { videoId: string; status: string }[] } | null,
) =>
  Object.fromEntries(
    (snapshot?.videos ?? []).map((video) => [video.videoId, video.status]),
  )

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('useHeadsetLibrary', () => {
  // #489: the headset answers its library late while it downloads, and the
  // first progress event used to replace the whole library.
  it('keeps the mirror under a download that reports before the library', () => {
    const { emit, result } = setup()
    emit(ROOM_EVENT.RoomComplete)
    emit(VIDEO_EVENT.DownloadProgress, {
      videoId: 'river',
      bytesDownloaded: 10,
      sizeBytes: 100,
    })

    expect(statuses(result.current.snapshot)).toEqual({
      lake: 'ready',
      trail: 'requested',
      river: 'downloading',
    })
  })

  it('keeps a video deleted before the report hidden', () => {
    const { emit, result } = setup()
    emit(ROOM_EVENT.RoomComplete)
    emit(VIDEO_EVENT.DeleteAck, 'lake')

    expect(statuses(result.current.snapshot)).toEqual({ trail: 'requested' })
  })

  it('waits for a new report when the headset comes back', () => {
    const { emit, result } = setup()
    emit(ROOM_EVENT.RoomComplete)
    emit(VIDEO_EVENT.LibraryState, {
      freeBytes: 2_000,
      videos: [{ videoId: 'river', status: 'ready' }],
    })
    expect(statuses(result.current.snapshot)).toEqual({
      river: 'ready',
      trail: 'requested',
    })

    emit(ROOM_EVENT.MemberLeft, { memberId: 'vr' })
    emit(ROOM_EVENT.RoomComplete)

    // Not the previous connection's report: the mirror until a new one.
    expect(statuses(result.current.snapshot)).toEqual({
      lake: 'ready',
      trail: 'requested',
    })
  })

  it('resends a request the headset never saw only after it reports', () => {
    const { emit, video } = setup()
    emit(ROOM_EVENT.RoomComplete)
    emit(VIDEO_EVENT.DownloadProgress, {
      videoId: 'river',
      bytesDownloaded: 10,
      sizeBytes: 100,
    })
    expect(video.DownloadStart).not.toHaveBeenCalled()

    emit(VIDEO_EVENT.LibraryState, {
      freeBytes: 2_000,
      videos: [{ videoId: 'lake', status: 'ready' }],
    })
    expect(video.DownloadStart).toHaveBeenCalledWith('trail')
  })
})
