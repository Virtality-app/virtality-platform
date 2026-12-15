import type { Translate } from '@/i18n/translate'
import type { VideoDownloadFailureReason } from '@virtality/shared/types'
import type {
  HeadsetCatalogVideo,
  HeadsetLibrarySnapshot,
} from '@/lib/headset-library-rows'

export type DeviceVideoReportView = {
  reportedAt: string | null
  freeBytes: number | null
  videos: Array<{
    videoId: string
    status: 'requested' | 'downloading' | 'paused' | 'ready' | 'failed'
    bytesDownloaded: number | null
    sizeBytes: number | null
    reason: VideoDownloadFailureReason | null
  }>
}

export type HeadsetListItem = {
  id: string
  name: string
  online: boolean
  readyCount: number
  totalCount: number
  freeBytes: number | null
  reportedAt: string | null
  usedBytes: number
}

export function toLibrarySnapshot(
  report: DeviceVideoReportView | null | undefined,
): HeadsetLibrarySnapshot | null {
  if (!report) return null
  const videos = Array.isArray(report.videos) ? report.videos : []
  return {
    freeBytes: report.freeBytes,
    reportedAt: report.reportedAt,
    videos: videos.map((video) => ({
      videoId: video.videoId,
      status: video.status,
      bytesDownloaded: video.bytesDownloaded,
      sizeBytes: video.sizeBytes,
      reason: video.reason ?? undefined,
    })),
  }
}

export function vrVideoBanner(
  input: {
    roomComplete: boolean
    replaced: boolean
    pollOnline: boolean
  },
  t: Translate,
): string | null {
  if (input.replaced || input.roomComplete) return null
  if (input.pollOnline) return t('banner.connecting', { ns: 'vr-video' })
  return t('banner.turnOn', { ns: 'vr-video' })
}

export function selectedHeadsetOnline(input: {
  roomComplete: boolean
  pollOnline: boolean
}): boolean {
  return input.roomComplete || input.pollOnline
}

export function toCatalogVideos(
  videos:
    | Array<{
        id: string
        title: string
        activity: 'CYCLING' | 'WALKING'
        durationSec: number | null
        sizeBytes: number
        thumbnailUrl: string | null
      }>
    | undefined,
): HeadsetCatalogVideo[] {
  return Array.isArray(videos) ? videos : []
}

/**
 * While online the headset's live report wins, but it cannot know about a
 * `requested` row (console intent). Carry those over so the physio can see
 * and withdraw a request the headset never acknowledged.
 */
export function overlayRequestedRows(
  live: HeadsetLibrarySnapshot,
  mirror: HeadsetLibrarySnapshot | null,
): HeadsetLibrarySnapshot {
  if (!mirror) return live
  const known = new Set(live.videos.map((video) => video.videoId))
  const requested = mirror.videos.filter(
    (video) => video.status === 'requested' && !known.has(video.videoId),
  )
  return requested.length === 0
    ? live
    : { ...live, videos: [...live.videos, ...requested] }
}

/**
 * What a page shows for one headset: the live report while the headset is in
 * the room, the Library Mirror otherwise. The mirror is refreshed by every
 * `videoLibraryState` the console relays, so it is the headset's last word.
 * A sleeping headset can complete the room without ever reporting; until a
 * live report arrives the mirror stays on screen.
 *
 * Download events can arrive before that report (a headset busy with a
 * download may answer late). They describe single videos, not the library,
 * so until `reported` they only update their own rows over the mirror.
 */
export function resolveHeadsetSnapshot(input: {
  live: HeadsetLibrarySnapshot | null
  mirror: HeadsetLibrarySnapshot | null
  online: boolean
  /** The headset has sent its whole library on this connection. */
  reported: boolean
}): HeadsetLibrarySnapshot | null {
  if (!input.online || !input.live) return input.mirror
  if (input.reported) return overlayRequestedRows(input.live, input.mirror)
  if (!input.mirror) return input.live

  const updated = new Set(input.live.videos.map((video) => video.videoId))
  return {
    ...input.mirror,
    videos: [
      ...input.mirror.videos.filter((video) => !updated.has(video.videoId)),
      ...input.live.videos,
    ],
  }
}
