'use client'
import { useEffect } from 'react'
import { watchUncaughtErrors } from '@virtality/react-query/logging'
import { clientLog } from '@/lib/client-log'

/**
 * Logs uncaught errors and unhandled rejections as
 * `console.browser.uncaught_error`. Only signed-in pages reach Loki: the
 * write needs a session.
 */
export default function UncaughtErrorLogger() {
  useEffect(
    () =>
      watchUncaughtErrors((attributes) =>
        clientLog.error('console.browser.uncaught_error', attributes),
      ),
    [],
  )
  return null
}
