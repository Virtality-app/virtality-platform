import type { Translate } from '@/i18n/translate'
import type { VideoDownloadFailureReason } from '@virtality/shared/types'
import type {
  HeadsetCatalogVideo,
  HeadsetLibraryEntry,
  HeadsetLibrarySnapshot,
} from '@/lib/headset-library-rows'
import type { LiveLibrary, LiveVideoChange } from '@/lib/headset-library-live'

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
 * Before the headset reports, the videos events told the console about,
 * shown over the Library Mirror. Every other video keeps the mirror's row,
 * and a video the headset deleted or cancelled stays hidden.
 */
function applyChangesToMirror(
  changes: ReadonlyMap<string, LiveVideoChange>,
  mirror: HeadsetLibrarySnapshot | null,
): HeadsetLibrarySnapshot | null {
  if (changes.size === 0) return mirror
  const rows = new Map<string, HeadsetLibraryEntry>(
    (mirror?.videos ?? []).map((video) => [video.videoId, video]),
  )
  for (const [videoId, change] of changes) {
    if (change === 'removed') rows.delete(videoId)
    else rows.set(videoId, { ...rows.get(videoId), ...change })
  }
  return {
    freeBytes: mirror?.freeBytes ?? null,
    reportedAt: mirror?.reportedAt,
    videos: [...rows.values()],
  }
}

/**
 * What a page shows for one headset: the Library Mirror until the headset is
 * in the room, then its Library State once it reports. The mirror is
 * refreshed by every `videoLibraryState` the console relays, so it is the
 * headset's last word. A headset in the room that has not reported yet (a
 * sleeping headset, or one busy with a download) shows the mirror with the
 * changes its events made.
 */
export function resolveHeadsetSnapshot(input: {
  live: LiveLibrary
  mirror: HeadsetLibrarySnapshot | null
  online: boolean
}): HeadsetLibrarySnapshot | null {
  const { live, mirror } = input
  if (!input.online) return mirror
  if (live.kind === 'waitingForReport') {
    return applyChangesToMirror(live.changes, mirror)
  }
  return overlayRequestedRows(
    { videos: live.state.videos, freeBytes: live.state.freeBytes },
    mirror,
  )
}
