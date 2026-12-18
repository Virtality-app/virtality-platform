'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SocketWithQuery } from '@/types/models'
import { createDeviceEmitter, subscribe } from '@/lib/device-event-controller'
import { CASTING_EVENT, getServerUrl } from '@virtality/shared/types'

const base = getServerUrl()

export type CastingStatus =
  | 'idle'
  | 'requesting'
  | 'negotiating'
  | 'connected'
  | 'error'

type IceServersResponse = {
  iceServers?: RTCIceServer[]
}

async function getCastingIceServers(): Promise<RTCIceServer[]> {
  const response = await fetch(`${base}/api/casting/ice-servers`, {
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error('Failed to load casting ICE servers')
  }

  const data = (await response.json()) as IceServersResponse

  if (!Array.isArray(data.iceServers) || data.iceServers.length === 0) {
    throw new Error('Casting ICE server response is empty')
  }

  return data.iceServers
}

/**
 * WebRTC casting handshake: console requests offer -> VR sends offer ->
 * console creates answer and sends it. Attaches remote video track to videoRef.
 * ICE servers are loaded from the backend so TURN credentials stay private.
 */
export function useCastingHandshake(socket: SocketWithQuery | null) {
  const [status, setStatus] = useState<CastingStatus>('idle')
  const videoRef = useRef<HTMLVideoElement>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const emitterRef = useRef<ReturnType<typeof createDeviceEmitter> | null>(null)
  const pendingRemoteCandidatesRef = useRef<RTCIceCandidateInit[]>([])
  const iceServersRef = useRef<RTCIceServer[]>([])

  const emitter = useMemo(
    () => (socket ? createDeviceEmitter(socket) : null),
    [socket],
  )

  useEffect(() => {
    emitterRef.current = emitter
  }, [emitter])

  const flushPendingRemoteCandidates = useCallback(async () => {
    const pc = pcRef.current
    if (!pc?.remoteDescription) return

    const candidates = pendingRemoteCandidatesRef.current
    pendingRemoteCandidatesRef.current = []

    for (const candidate of candidates) {
      try {
        await pc.addIceCandidate(candidate)
      } catch (e) {
        console.warn('[casting] Failed to add queued ICE candidate:', e)
      }
    }
  }, [])

  // `subscribe()` has already parsed the headset's JSON text.
  const handleRemoteCandidate = useCallback(async (candidate: unknown) => {
    try {
      if (!candidate) return

      const pc = pcRef.current
      if (!pc?.remoteDescription) {
        pendingRemoteCandidatesRef.current.push(
          candidate as RTCIceCandidateInit,
        )
        return
      }

      await pc.addIceCandidate(candidate as RTCIceCandidateInit)
    } catch (e) {
      console.warn('[casting] Failed to handle remote ICE candidate:', e)
    }
  }, [])

  const handleOffer = useCallback(
    async (offer: unknown) => {
      if (!socket || !emitter) return
      try {
        setStatus('negotiating')
        const offerDesc = offer as Record<string, unknown> &
          RTCSessionDescriptionInit
        if (offerDesc && typeof offerDesc === 'object') {
          offerDesc.type = ((offerDesc.type as string)?.toLowerCase?.() ??
            'offer') as RTCSdpType
        }

        // An offer from an earlier request replaces its connection.
        pcRef.current?.close()
        const pc = new RTCPeerConnection({ iceServers: iceServersRef.current })
        pcRef.current = pc

        pc.ontrack = (event) => {
          if (videoRef.current?.srcObject) return
          if (event.streams?.[0]) {
            videoRef.current!.srcObject = event.streams[0]
          } else {
            videoRef.current!.srcObject = new MediaStream([event.track])
          }
          setStatus('connected')
        }

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            emitter.casting.Candidate(event.candidate.toJSON())
          }
        }

        pc.oniceconnectionstatechange = () => {
          if (pc.iceConnectionState === 'failed') {
            console.warn('[casting] ICE connection failed')
            setStatus('error')
          }
        }

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'failed') {
            setStatus('error')
          }
        }

        await pc.setRemoteDescription(offerDesc)
        await flushPendingRemoteCandidates()

        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)

        const answerDesc = pc.localDescription
        if (answerDesc) {
          emitter.casting.Answer(answerDesc)
        }
      } catch (e) {
        console.error('[casting] Error handling offer:', e)
        pcRef.current?.close()
        pcRef.current = null
        setStatus('error')
      }
    },
    [socket, emitter, flushPendingRemoteCandidates],
  )

  useEffect(() => {
    if (!socket) return
    const unsubscribe = subscribe(socket, CASTING_EVENT, {
      Offer: handleOffer,
      Candidate: handleRemoteCandidate,
    })
    return () => {
      unsubscribe()
    }
  }, [socket, handleOffer, handleRemoteCandidate])

  /** Closes the console's side of the stream. */
  const closeConnection = useCallback(() => {
    pcRef.current?.close()
    pcRef.current = null
    pendingRemoteCandidatesRef.current = []
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((t) => t.stop())
      videoRef.current.srcObject = null
    }
  }, [])

  const startCasting = useCallback(async () => {
    if (!socket?.connected || !emitter) {
      console.warn('[casting] Socket not connected')
      setStatus('error')
      return
    }
    setStatus('requesting')
    try {
      iceServersRef.current = await getCastingIceServers()
    } catch (e) {
      console.error('[casting] Failed to load ICE servers:', e)
      setStatus('error')
      return
    }
    emitter.casting.RequestOffer(JSON.stringify(iceServersRef.current))
  }, [socket, emitter])

  /**
   * Stops the stream and asks the headset for a new one. The headset ignores
   * a request while it is still casting, so the stop goes first.
   */
  const restartCasting = useCallback(async () => {
    closeConnection()
    emitter?.casting.StopCasting()
    await startCasting()
  }, [closeConnection, emitter, startCasting])

  const stopCasting = useCallback(() => {
    closeConnection()
    setStatus('idle')
    emitter?.casting.StopCasting()
  }, [closeConnection, emitter])

  useEffect(() => {
    return () => {
      pcRef.current?.close()
      pcRef.current = null
      pendingRemoteCandidatesRef.current = []
      emitterRef.current?.casting.StopCasting()
    }
  }, [])

  return { startCasting, restartCasting, stopCasting, videoRef, status }
}
