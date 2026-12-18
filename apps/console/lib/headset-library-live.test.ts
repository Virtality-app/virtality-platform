import { describe, expect, it } from 'vitest'
import {
  applyDownloadComplete,
  applyDownloadProgress,
  clampBytesDownloaded,
  normalizeLiveLibraryState,
  requestedVideoIds,
  selectDownloadsToResume,
  applyVideoEvent,
  liveLibraryEntry,
  removeLibraryEntry,
  reportedLibrary,
  WAITING_FOR_REPORT,
  type LiveLibraryState,
} from './headset-library-live.js'

describe('headset library live updates', () => {
  it('records download progress on the matching video', () => {
    const next = applyDownloadProgress(
      { videos: [], freeBytes: 9 },
      {
        videoId: 'trail',
        bytesDownloaded: 10,
        sizeBytes: 40,
        stalled: false,
      },
    )

    expect(next.videos).toEqual([
      {
        videoId: 'trail',
        status: 'downloading',
        bytesDownloaded: 10,
        sizeBytes: 40,
        stalled: false,
      },
    ])
  })

  it('marks a completed video ready and drops its in-flight byte counts', () => {
    const next = applyDownloadComplete(
      {
        videos: [
          {
            videoId: 'trail',
            status: 'downloading',
            bytesDownloaded: 39,
            sizeBytes: 40,
          },
        ],
        freeBytes: 9,
      },
      'trail',
    )

    expect(next.videos[0]).toEqual({
      videoId: 'trail',
      status: 'ready',
      bytesDownloaded: undefined,
      sizeBytes: undefined,
      stalled: false,
    })
  })

  it('treats a missing videos field as an empty library', () => {
    expect(normalizeLiveLibraryState({ freeBytes: 12 })).toEqual({
      videos: [],
      freeBytes: 12,
    })
  })

  it('treats a non-array videos field as an empty library', () => {
    expect(normalizeLiveLibraryState({ videos: {}, freeBytes: 12 })).toEqual({
      videos: [],
      freeBytes: 12,
    })
  })

  it('applies progress when the current library has no videos array', () => {
    const next = applyDownloadProgress({ freeBytes: 9 } as LiveLibraryState, {
      videoId: 'trail',
      bytesDownloaded: 10,
      sizeBytes: 40,
      stalled: false,
    })

    expect(next.videos).toEqual([
      {
        videoId: 'trail',
        status: 'downloading',
        bytesDownloaded: 10,
        sizeBytes: 40,
        stalled: false,
      },
    ])
  })

  it('clamps a wrapped 32-bit progress counter to the file size', () => {
    const wrapped = 1_116_782 + 2 ** 32
    expect(clampBytesDownloaded(wrapped, 1_116_782)).toBe(1_116_782)
    expect(clampBytesDownloaded(10, 40)).toBe(10)
    expect(clampBytesDownloaded(10, 0)).toBe(10)
    expect(clampBytesDownloaded(-5, 40)).toBe(0)

    const next = applyDownloadProgress(
      { videos: [], freeBytes: 0 },
      {
        videoId: 'trail',
        bytesDownloaded: wrapped,
        sizeBytes: 1_116_782,
        stalled: false,
      },
    )
    expect(next.videos[0]?.bytesDownloaded).toBe(1_116_782)
  })
})

describe('resuming unacknowledged download requests', () => {
  const mirror = {
    devices: [
      {
        deviceId: 'hs-1',
        report: {
          videos: [
            { videoId: 'trail', status: 'requested' },
            { videoId: 'lake', status: 'requested' },
            { videoId: 'city', status: 'ready' },
          ],
        },
      },
      { deviceId: 'hs-2', report: null },
    ],
  }

  it('lists the requested rows of one headset', () => {
    expect(requestedVideoIds(mirror, 'hs-1')).toEqual(['trail', 'lake'])
    expect(requestedVideoIds(mirror, 'hs-2')).toEqual([])
    expect(requestedVideoIds(mirror, null)).toEqual([])
    expect(requestedVideoIds(undefined, 'hs-1')).toEqual([])
  })

  it('resends only what the headset does not report and was not sent yet', () => {
    const live: LiveLibraryState = {
      freeBytes: 0,
      videos: [
        { videoId: 'trail', status: 'downloading' },
        { videoId: 'lake', status: 'requested' },
      ],
    }
    expect(
      selectDownloadsToResume({
        requested: ['trail', 'lake', 'river'],
        live,
        alreadySent: new Set(['river']),
      }),
    ).toEqual(['lake'])
  })

  it('treats a console-local requested row as not reported', () => {
    const live: LiveLibraryState = {
      freeBytes: 0,
      videos: [{ videoId: 'trail', status: 'requested' }],
    }
    expect(
      selectDownloadsToResume({
        requested: ['trail'],
        live,
        alreadySent: new Set(),
      }),
    ).toEqual(['trail'])
    expect(
      selectDownloadsToResume({
        requested: ['trail'],
        live: null,
        alreadySent: new Set(),
      }),
    ).toEqual(['trail'])
  })
})

describe('applyVideoEvent', () => {
  const progress = (bytesDownloaded: number) => (state: LiveLibraryState) =>
    applyDownloadProgress(state, {
      videoId: 'lake',
      bytesDownloaded,
      sizeBytes: 100,
    })

  it('before the report, keeps one change per video and nothing else', () => {
    let live = applyVideoEvent(WAITING_FOR_REPORT, 'lake', progress(10))
    live = applyVideoEvent(live, 'lake', progress(60))

    expect(live).toEqual({
      kind: 'waitingForReport',
      changes: new Map([
        [
          'lake',
          {
            videoId: 'lake',
            status: 'downloading',
            bytesDownloaded: 60,
            sizeBytes: 100,
            stalled: undefined,
          },
        ],
      ]),
    })
  })

  it('before the report, records a removed video', () => {
    const live = applyVideoEvent(WAITING_FOR_REPORT, 'trail', (state) =>
      removeLibraryEntry(state, 'trail'),
    )

    expect(live).toEqual({
      kind: 'waitingForReport',
      changes: new Map([['trail', 'removed']]),
    })
    expect(liveLibraryEntry(live, 'trail')).toBeUndefined()
  })

  it('after the report, applies the event to the reported library', () => {
    const reported = reportedLibrary({
      freeBytes: 500,
      videos: [{ videoId: 'trail', status: 'ready' }],
    })

    const live = applyVideoEvent(reported, 'lake', progress(10))

    expect(live).toEqual({
      kind: 'reported',
      state: {
        freeBytes: 500,
        videos: [
          { videoId: 'trail', status: 'ready' },
          {
            videoId: 'lake',
            status: 'downloading',
            bytesDownloaded: 10,
            sizeBytes: 100,
            stalled: undefined,
          },
        ],
      },
    })
    expect(liveLibraryEntry(live, 'trail')?.status).toBe('ready')
  })
})
