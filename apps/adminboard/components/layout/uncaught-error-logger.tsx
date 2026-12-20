'use client'
import { useEffect } from 'react'
import { watchUncaughtErrors } from '@virtality/react-query/logging'
import { clientLog } from '@/lib/client-log'

/**
 * Logs uncaught errors and unhandled rejections as
 * `adminboard.browser.uncaught_error`.
 */
export default function UncaughtErrorLogger() {
  useEffect(
    () =>
      watchUncaughtErrors((attributes) =>
        clientLog.error('adminboard.browser.uncaught_error', attributes),
      ),
    [],
  )
  return null
}
