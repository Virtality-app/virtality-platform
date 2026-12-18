'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ROOM_EVENT,
  VIDEO_EVENT,
  type VideoLibraryStatePayload,
} from '@virtality/shared/types'
import { useDeviceVideosForUser } from '@virtality/react-query'
import useSocketConnection from '@/hooks/use-socket-connection'
import { subscribe } from '@/lib/device-event-controller'
import { isReplacementNoticeError } from '@/lib/socket-replacement-notice'
import type { HeadsetDidNotConfirmReason } from '@/lib/headset-did-not-confirm'
import { useHeadsetLibraryMirror } from '@/hooks/use-headset-library-mirror'
import { notify } from '@/lib/notify'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'
import { videoFailureMessage } from '@/lib/video-failure-message'
import {
  applyDownloadAck,
  applyDownloadComplete,
  applyDownloadFailed,
  applyDownloadPaused,
  applyDownloadProgress,
  applyDownloadRequested,
  applyVideoEvent,
  liveLibraryEntry,
  removeLibraryEntry,
  reportedLibrary,
  requestedVideoIds,
  selectDownloadsToResume,
  WAITING_FOR_REPORT,
  type LiveLibrary,
  type LiveLibraryState,
} from '@/lib/headset-library-live'
import {
  resolveHeadsetSnapshot,
  toLibrarySnapshot,
} from '@/lib/vr-video-page-state'
import type { VRDevice } from '@/types/models'

export const DOWNLOAD_ACK_TIMEOUT_MS = 5_000

/**
 * Live Headset Library for one headset. `enabled: false` (the patient
 * dashboard outside Immersive Video mode) keeps the hook mounted but silent:
 * no socket subscription, no `videoLibraryStateRequest`, no mirror writes.
 */
export function useHeadsetLibrary(
  device?: VRDevice | null,
  options?: { autoConnect?: boolean; enabled?: boolean },
) {
  const autoConnect = options?.autoConnect ?? true
  const enabled = options?.enabled ?? true
  const { connect, disconnect, connectionState, connectionError } =
    useSocketConnection({ device })
  const [roomComplete, setRoomComplete] = useState(false)
  const [live, setLive] = useState<LiveLibrary>(WAITING_FOR_REPORT)
  const [replaced, setReplaced] = useState(false)
  const [replacementDialogOpen, setReplacementDialogOpen] = useState(false)
  const [confirmReason, setConfirmReason] =
    useState<HeadsetDidNotConfirmReason | null>(null)
  const pendingDownloadRef = useRef<string | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** Download Requests sent on this connection; resumed at most once each. */
  const sentDownloadsRef = useRef(new Set<string>())
  const deviceRef = useRef(device)
  deviceRef.current = device
  const liveRef = useRef(live)
  liveRef.current = live
  const mirror = useHeadsetLibraryMirror(device?.data.deviceId)
  const mirrorQuery = useDeviceVideosForUser()
  const mirrorRequested = useMemo(
    () => requestedVideoIds(mirrorQuery.data, device?.data.deviceId),
    [mirrorQuery.data, device?.data.deviceId],
  )

  const mirrorReport = mirrorQuery.data?.devices.find(
    (entry) => entry.id === device?.data.id,
  )?.report

  /** Applies one video's headset event to the live library. */
  const applyEvent = useCallback(
    (videoId: string, apply: (state: LiveLibraryState) => LiveLibraryState) =>
      setLive((current) => applyVideoEvent(current, videoId, apply)),
    [],
  )

  const clearPendingDownload = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    pendingDownloadRef.current = null
  }, [])

  useEffect(() => {
    if (
      connectionState === 'failed' &&
      isReplacementNoticeError(connectionError)
    ) {
      setReplaced(true)
      setReplacementDialogOpen(true)
      setRoomComplete(false)
      clearPendingDownload()
    }
  }, [clearPendingDownload, connectionError, connectionState])

  useEffect(() => {
    if (replaced) return
    setRoomComplete(false)
    setLive(WAITING_FOR_REPORT)
    clearPendingDownload()
    sentDownloadsRef.current.clear()
  }, [clearPendingDownload, device?.data.id, replaced])

  /**
   * Emits `videoDownloadStart` and waits for the ack. A physio's click that
   * goes unanswered is reported; a resumed request stays quiet.
   */
  const startDownload = useCallback(
    (videoId: string, options: { resumed: boolean }) => {
      const target = deviceRef.current
      if (!target || pendingDownloadRef.current != null) return

      pendingDownloadRef.current = videoId
      sentDownloadsRef.current.add(videoId)
      target.events.video.DownloadStart(videoId)
      applyEvent(videoId, (state) => applyDownloadRequested(state, videoId))
      if (!options.resumed) mirror.onRequested(videoId)
      timeoutRef.current = setTimeout(() => {
        if (pendingDownloadRef.current !== videoId) return
        clearPendingDownload()
        if (!options.resumed) setConfirmReason('didnt-respond')
      }, DOWNLOAD_ACK_TIMEOUT_MS)
    },
    [applyEvent, clearPendingDownload, mirror],
  )

  // A `requested` mirror row the headset does not report is a request it
  // never received; send it again once the headset has reported. One at a
  // time: the next goes out when the current one is acknowledged.
  useEffect(() => {
    if (!roomComplete || replaced || live.kind !== 'reported') return
    if (pendingDownloadRef.current != null) return
    const [next] = selectDownloadsToResume({
      requested: mirrorRequested,
      live: live.state,
      alreadySent: sentDownloadsRef.current,
    })
    if (next) startDownload(next, { resumed: true })
  }, [live, mirrorRequested, replaced, roomComplete, startDownload])

  useEffect(() => {
    if (!autoConnect || !device?.data.deviceId || replaced) return

    device.mutations.setDeviceRoomCode(device.data.deviceId)
    void connect()

    // Switching headsets leaves the previous room. Leaving the page does
    // not: the connection belongs to the app, not to this page.
    return () => {
      if (deviceRef.current?.data.id !== device.data.id) disconnect()
    }
    // Connect/disconnect are not stable; join follows the selected headset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoConnect, device, replaced])

  useEffect(() => {
    const socket = device?.socket
    if (!socket || !enabled) return

    // Each connection waits for the headset's own report: what an earlier
    // one said may no longer hold.
    setLive(WAITING_FOR_REPORT)

    const markIncomplete = () => {
      if (pendingDownloadRef.current != null) {
        clearPendingDownload()
        setConfirmReason('disconnected')
      }
      // The headset left; whatever it did not ack may be resent on return.
      sentDownloadsRef.current.clear()
      setRoomComplete(false)
      setLive(WAITING_FOR_REPORT)
    }

    const unsubscribeRoom = subscribe(socket, ROOM_EVENT, {
      RoomComplete: () => {
        setRoomComplete(true)
        setLive(WAITING_FOR_REPORT)
        deviceRef.current?.events.video.LibraryStateRequest()
      },
      MemberLeft: markIncomplete,
    })

    const unsubscribeVideo = subscribe(socket, VIDEO_EVENT, {
      LibraryState: (payload: VideoLibraryStatePayload) => {
        const next = reportedLibrary(payload)
        setLive(next)
        setRoomComplete(true)
        mirror.onLibraryState(next.state)
      },
      DownloadAck: (videoId: string) => {
        if (pendingDownloadRef.current === videoId) {
          clearPendingDownload()
        }
        applyEvent(videoId, (state) => applyDownloadAck(state, videoId))
        mirror.onAck(videoId)
      },
      DownloadProgress: (payload) => {
        applyEvent(payload.videoId, (state) =>
          applyDownloadProgress(state, payload),
        )
        mirror.onProgress(payload)
      },
      DownloadComplete: (videoId: string) => {
        applyEvent(videoId, (state) => applyDownloadComplete(state, videoId))
        mirror.onComplete(videoId)
        // Confirm the file is listed rather than trusting the event alone.
        deviceRef.current?.events.video.LibraryStateRequest()
      },
      DownloadFailed: (payload) => {
        applyEvent(payload.videoId, (state) =>
          applyDownloadFailed(state, payload),
        )
        mirror.onFailed(payload)
      },
      DownloadPaused: (payload) => {
        applyEvent(payload.videoId, (state) =>
          applyDownloadPaused(state, payload),
        )
        mirror.onPaused(payload)
      },
      // The headset confirmed the file (or `.part`) is gone: no row.
      DownloadCancelAck: (videoId: string) => {
        applyEvent(videoId, (state) => removeLibraryEntry(state, videoId))
        mirror.onRemoved(videoId)
      },
      DeleteAck: (videoId: string) => {
        applyEvent(videoId, (state) => removeLibraryEntry(state, videoId))
        mirror.onRemoved(videoId)
      },
      // The ack already dropped the row; these only tell the physio the outcome.
      DownloadCancelComplete: (videoId: string) => {
        notify.success({
          key: 'headset.downloadCancelled',
          ns: 'layout',
          options: { videoId },
        })
      },
      DownloadCancelFailed: (payload) => {
        notify.error(videoFailureMessage('Cancel failed', payload))
      },
      DeleteComplete: (videoId: string) => {
        notify.success({
          key: 'headset.videoDeleted',
          ns: 'layout',
          options: { videoId },
        })
      },
      DeleteFailed: (payload) => {
        notify.error(videoFailureMessage('Delete failed', payload))
      },
    })

    socket.on('disconnect', markIncomplete)

    if (socket.connected) {
      deviceRef.current?.events.video.LibraryStateRequest()
    }

    return () => {
      unsubscribeRoom()
      unsubscribeVideo()
      socket.off('disconnect', markIncomplete)
    }
  }, [mirror, applyEvent, clearPendingDownload, device, enabled])

  const readyDevice = useCallback((): VRDevice | null => {
    if (!device || !enabled || !roomComplete || replaced) return null
    return device
  }, [device, enabled, replaced, roomComplete])

  const sendDownloadStart = useCallback(
    (videoId: string) => {
      if (!readyDevice()) return
      startDownload(videoId, { resumed: false })
      trackAnalyticsEvent('immersive_video_download_requested', {
        video_id: videoId,
      })
    },
    [readyDevice, startDownload],
  )

  const sendDownloadPause = useCallback(
    (videoId: string) => {
      readyDevice()?.events.video.DownloadPause(videoId)
    },
    [readyDevice],
  )

  const sendDownloadCancel = useCallback(
    (videoId: string) => {
      const target = readyDevice()
      if (!target) return
      target.events.video.DownloadCancel(videoId)
      // A `requested` row is console intent; withdraw it without waiting for
      // a headset that may never have seen the request.
      const entry = liveLibraryEntry(liveRef.current, videoId)
      if (
        pendingDownloadRef.current === videoId ||
        entry?.status === 'requested'
      ) {
        if (pendingDownloadRef.current === videoId) clearPendingDownload()
        applyEvent(videoId, (state) => removeLibraryEntry(state, videoId))
        mirror.onRemoved(videoId)
      }
    },
    [applyEvent, clearPendingDownload, mirror, readyDevice],
  )

  const sendDelete = useCallback(
    (videoId: string) => {
      readyDevice()?.events.video.Delete(videoId)
    },
    [readyDevice],
  )

  /** What to show for this headset: see `resolveHeadsetSnapshot`. */
  const snapshot = useMemo(
    () =>
      resolveHeadsetSnapshot({
        live,
        mirror: toLibrarySnapshot(mirrorReport),
        online: roomComplete && !replaced,
      }),
    [live, mirrorReport, replaced, roomComplete],
  )

  return {
    roomComplete,
    snapshot,
    replaced,
    replacementDialogOpen,
    confirmReason,
    dismissConfirm: () => setConfirmReason(null),
    dismissReplacementDialog: () => setReplacementDialogOpen(false),
    sendDownloadStart,
    sendDownloadPause,
    sendDownloadCancel,
    sendDelete,
  }
}
