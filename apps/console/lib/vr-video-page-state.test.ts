import { describe, expect, it } from 'vitest'
import { createTestI18n } from '@/i18n/test-i18n'
import {
  resolveHeadsetSnapshot,
  selectedHeadsetOnline,
  toLibrarySnapshot,
  vrVideoBanner,
} from './vr-video-page-state.js'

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
  const live = {
    freeBytes: 5,
    videos: [{ videoId: 'v1', status: 'ready' as const }],
  }
  const mirror = {
    freeBytes: 1,
    reportedAt: '2026-09-13T10:00:00.000Z',
    videos: [
      { videoId: 'v1', status: 'ready' as const },
      { videoId: 'v2', status: 'requested' as const },
    ],
  }

  it('shows the mirror while the headset is not in the room', () => {
    expect(
      resolveHeadsetSnapshot({ live, mirror, online: false, reported: true }),
    ).toBe(mirror)
  })

  it('shows the live report with requested rows overlaid once in the room', () => {
    expect(
      resolveHeadsetSnapshot({ live, mirror, online: true, reported: true }),
    ).toEqual({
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
        live: null,
        mirror,
        online: true,
        reported: false,
      }),
    ).toBe(mirror)
  })

  it('shows nothing offline without a mirror', () => {
    expect(
      resolveHeadsetSnapshot({
        live,
        mirror: null,
        online: false,
        reported: true,
      }),
    ).toBe(null)
  })

  describe('when download events arrive before the headset reports', () => {
    const downloading = {
      videoId: 'v3',
      status: 'downloading' as const,
      bytesDownloaded: 40,
      sizeBytes: 100,
    }

    it("keeps the mirror's videos and adds the download", () => {
      expect(
        resolveHeadsetSnapshot({
          live: { freeBytes: 0, videos: [downloading] },
          mirror,
          online: true,
          reported: false,
        }),
      ).toEqual({
        freeBytes: 1,
        reportedAt: '2026-09-13T10:00:00.000Z',
        videos: [
          { videoId: 'v1', status: 'ready' },
          { videoId: 'v2', status: 'requested' },
          downloading,
        ],
      })
    })

    it('lets the event replace the mirror row of the same video', () => {
      expect(
        resolveHeadsetSnapshot({
          live: {
            freeBytes: 0,
            videos: [{ videoId: 'v2', status: 'downloading' as const }],
          },
          mirror,
          online: true,
          reported: false,
        })?.videos,
      ).toEqual([
        { videoId: 'v1', status: 'ready' },
        { videoId: 'v2', status: 'downloading' },
      ])
    })

    it('shows the events alone without a mirror', () => {
      const eventsOnly = { freeBytes: 0, videos: [downloading] }
      expect(
        resolveHeadsetSnapshot({
          live: eventsOnly,
          mirror: null,
          online: true,
          reported: false,
        }),
      ).toBe(eventsOnly)
    })
  })
})
