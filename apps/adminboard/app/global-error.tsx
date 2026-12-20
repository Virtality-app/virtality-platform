'use client'

import { GeistSans } from 'geist/font/sans'
import { useEffect } from 'react'
import './globals.css'
import ErrorState from '@/components/shared/error-state'
import { logRenderFailure } from '@/lib/browser-logs'
import { cn } from '@/lib/utils'

type GlobalErrorProps = {
  error: Error & { digest?: string }
  retry: () => void
}

/**
 * The root layout threw, so this replaces it, with no sidebar. It follows
 * the system colour scheme, because the theme provider isn't running.
 */
const GlobalError = ({ error, retry }: GlobalErrorProps) => {
  useEffect(() => {
    logRenderFailure(error, 'root')
  }, [error])

  return (
    <html lang='en'>
      <body
        className={cn(
          GeistSans.variable,
          'bg-background text-foreground grid min-h-svh place-items-center p-6 antialiased',
        )}
      >
        <title>Something went wrong · Virtality Adminboard</title>
        <ErrorState
          title="Adminboard couldn't load."
          error={error}
          onRetry={retry}
          className='w-full max-w-lg'
        />
      </body>
    </html>
  )
}

export default GlobalError
