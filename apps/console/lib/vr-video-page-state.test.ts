import { describe, expect, it } from 'vitest'
import { createTestI18n } from '@/i18n/test-i18n'
import {
  resolveHeadsetSnapshot,
  selectedHeadsetOnline,
  toLibrarySnapshot,
  vrVideoBanner,
} from './vr-video-page-state.js'
import {
  applyDownloadPaused,
  applyDownloadProgress,
  applyVideoEvent,
  removeLibraryEntry,
  reportedLibrary,
  WAITING_FOR_REPORT,
  type LiveLibraryState,
} from './headset-library-live.js'

const i18n = createTestI18n()
const t = i18n.t.bind(i18n)

describe('vrVideoBanner', () => {
  it('asks the physio to turn the headset on when the poll is offline', () => {
    expect(
      vrVideoBanner(
        {
          roomComplete: false,
          replaced: false,
          pollOnline: false,
        },
        t,
      ),
    ).toBe('Turn the headset on and open the app to download videos.')
  })

  it('shows connecting copy when the poll is online but the room is not complete', () => {
    expect(
      vrVideoBanner(
        {
          roomComplete: false,
          replaced: false,
          pollOnline: true,
        },
        t,
      ),
    ).toBe('Connecting to headset…')
  })

  it('hides the banner once the room is complete', () => {
    expect(
      vrVideoBanner(
        {
          roomComplete: true,
          replaced: false,
          pollOnline: false,
        },
        t,
      ),
    ).toBeNull()
  })
})

describe('selectedHeadsetOnline', () => {
  it('treats a complete room as online even if the poll is stale', () => {
    expect(
      selectedHeadsetOnline({ roomComplete: true, pollOnline: false }),
    ).toBe(true)
  })
})

describe('toLibrarySnapshot', () => {
  it('returns an empty video list when the mirror omits videos', () => {
    expect(
      toLibrarySnapshot({
        reportedAt: '2026-09-13T10:00:00.000Z',
        freeBytes: 8,
        videos: undefined as unknown as [],
      }),
    ).toEqual({
      reportedAt: '2026-09-13T10:00:00.000Z',
      freeBytes: 8,
      videos: [],
    })
  })
})

describe('resolveHeadsetSnapshot', () => {
  const report = {
    freeBytes: 5,
    videos: [{ videoId: 'v1', status: 'ready' as const }],
  }
  const live = reportedLibrary(report)
  const mirror = {
    freeBytes: 1,
    reportedAt: '2026-09-13T10:00:00.000Z',
    videos: [
      { videoId: 'v1', status: 'ready' as const },
      { videoId: 'v2', status: 'requested' as const },
    ],
  }
  const progress =
    (videoId: string, bytesDownloaded: number) => (state: LiveLibraryState) =>
      applyDownloadProgress(state, {
        videoId,
        bytesDownloaded,
        sizeBytes: 100,
      })

  it('shows the mirror while the headset is not in the room', () => {
    expect(resolveHeadsetSnapshot({ live, mirror, online: false })).toBe(mirror)
  })

  it('shows the live report with requested rows overlaid once in the room', () => {
    expect(resolveHeadsetSnapshot({ live, mirror, online: true })).toEqual({
      freeBytes: 5,
      videos: [
        { videoId: 'v1', status: 'ready' },
        { videoId: 'v2', status: 'requested' },
      ],
    })
  })

  it('keeps the mirror while the room is complete but the headset has not reported', () => {
    expect(
      resolveHeadsetSnapshot({
        live: WAITING_FOR_REPORT,
        mirror,
        online: true,
      }),
    ).toBe(mirror)
  })

  it('shows nothing offline without a mirror', () => {
    expect(resolveHeadsetSnapshot({ live, mirror: null, online: false })).toBe(
      null,
    )
  })

  // #489: a download's progress arrived before the late report and replaced
  // the whole library, so v1 showed as not downloaded.
  it('updates only the downloading video over the mirror before the report', () => {
    const waiting = applyVideoEvent(
      WAITING_FOR_REPORT,
      'v3',
      progress('v3', 40),
    )

    expect(
      resolveHeadsetSnapshot({ live: waiting, mirror, online: true }),
    ).toEqual({
      freeBytes: 1,
      reportedAt: mirror.reportedAt,
      videos: [
        { videoId: 'v1', status: 'ready' },
        { videoId: 'v2', status: 'requested' },
        {
          videoId: 'v3',
          status: 'downloading',
          bytesDownloaded: 40,
          sizeBytes: 100,
          stalled: undefined,
        },
      ],
    })
  })

  it('keeps a video deleted before the report hidden', () => {
    const waiting = applyVideoEvent(WAITING_FOR_REPORT, 'v1', (state) =>
      removeLibraryEntry(state, 'v1'),
    )

    expect(
      resolveHeadsetSnapshot({ live: waiting, mirror, online: true })?.videos,
    ).toEqual([{ videoId: 'v2', status: 'requested' }])
  })

  it('keeps the mirror row details an event does not carry', () => {
    const pausedMirror = {
      ...mirror,
      videos: [
        {
          videoId: 'v3',
          status: 'downloading' as const,
          bytesDownloaded: 10,
          sizeBytes: 100,
        },
      ],
    }
    const waiting = applyVideoEvent(WAITING_FOR_REPORT, 'v3', (state) =>
      applyDownloadPaused(state, { videoId: 'v3', bytesDownloaded: 30 }),
    )

    expect(
      resolveHeadsetSnapshot({
        live: waiting,
        mirror: pausedMirror,
        online: true,
      })?.videos,
    ).toEqual([
      {
        videoId: 'v3',
        status: 'paused',
        bytesDownloaded: 30,
        sizeBytes: 100,
        stalled: false,
      },
    ])
  })
})
