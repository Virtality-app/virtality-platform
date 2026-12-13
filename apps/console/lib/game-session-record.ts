import { generateUUID } from '@virtality/shared/utils'
import type { GameRunEndPayload } from '@virtality/shared/types'

/** Mirrors the server's `endGame` reasons. */
export type GameSessionEndReason = 'STOPPED' | 'INTERRUPTED' | 'TIMED_OUT'

export type GameSessionRecorderDeps = {
  start: (input: { id: string; gameId: string }) => Promise<unknown>
  recordRun: (input: {
    sessionId: string
    run: GameRunEndPayload
  }) => Promise<unknown>
  end: (input: {
    sessionId: string
    endReason: GameSessionEndReason
  }) => Promise<unknown>
  /** The server refused the start (the paid gate). Nothing was saved. */
  onForbidden: (sessionId: string) => void
  /** The end call finished (or was skipped), so history can refresh. */
  onSettled: () => void
  onError?: (error: unknown) => void
}

type OpenSession = {
  id: string
  /** The start failed, so nothing else can be saved for this session. */
  dead: boolean
  runKeys: Set<string>
}

export function isForbiddenError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'FORBIDDEN'
  )
}

/**
 * Saves one **Game Session** with its **Game Runs**. Every save goes through
 * one queue, so a run that arrives while the start is still in flight waits
 * for it, and `end` is queued behind every run: the server refuses a run once
 * the session has ended, so the cut-short run that comes just before the end
 * ack must settle first. A failed save never blocks the ones behind it.
 */
export function createGameSessionRecorder(deps: GameSessionRecorderDeps) {
  let session: OpenSession | null = null
  let queue: Promise<void> = Promise.resolve()

  const enqueue = (job: () => Promise<void>) => {
    queue = queue.then(job).catch((error) => deps.onError?.(error))
  }

  return {
    isOpen: () => session !== null,

    /** The headset confirmed the load. A second ack for an open session is ignored. */
    open(gameId: string): string | null {
      if (session) return null
      const opened: OpenSession = {
        id: generateUUID(),
        dead: false,
        runKeys: new Set(),
      }
      session = opened
      enqueue(async () => {
        try {
          await deps.start({ id: opened.id, gameId })
        } catch (error) {
          opened.dead = true
          if (isForbiddenError(error)) deps.onForbidden(opened.id)
          else deps.onError?.(error)
        }
      })
      return opened.id
    },

    /**
     * Carries on with a session an earlier page opened (a reload mid-game).
     * It already exists on the server, so nothing is started.
     */
    adopt(sessionId: string): boolean {
      if (session) return false
      session = { id: sessionId, dead: false, runKeys: new Set() }
      return true
    },

    /**
     * Closes sessions this page never held: ones a console left open that
     * the headset is no longer running.
     */
    closeStale(sessionIds: string[]) {
      if (sessionIds.length === 0) return
      enqueue(async () => {
        try {
          for (const sessionId of sessionIds) {
            try {
              await deps.end({ sessionId, endReason: 'INTERRUPTED' })
            } catch (error) {
              deps.onError?.(error)
            }
          }
        } finally {
          deps.onSettled()
        }
      })
    },

    /** A finished run. Dropped when no session is open; repeats are saved once. */
    recordRun(run: GameRunEndPayload) {
      const open = session
      if (!open) return
      const key = JSON.stringify(run)
      if (open.runKeys.has(key)) return
      open.runKeys.add(key)
      enqueue(async () => {
        if (open.dead) return
        await deps.recordRun({ sessionId: open.id, run })
      })
    },

    /** Closes the session once every run queued so far has settled. */
    end(endReason: GameSessionEndReason) {
      const open = session
      session = null
      if (!open) return
      enqueue(async () => {
        try {
          if (!open.dead) await deps.end({ sessionId: open.id, endReason })
        } finally {
          deps.onSettled()
        }
      })
    },

    /** Resolves when everything queued so far has settled. */
    flush: () => queue,
  }
}

export type GameSessionRecorder = ReturnType<typeof createGameSessionRecorder>
