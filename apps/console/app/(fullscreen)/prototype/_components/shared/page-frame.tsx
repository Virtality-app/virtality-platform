// PROTOTYPE: throwaway. Every page but the sentence: a way back, one plain
// headline, one action, and any session still running.

'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { cn } from '@/lib/utils'
import AccountMenu from './account-menu'
import { useClinicContext } from './clinic-context'
import LiveStrip from './live-strip'

const PageFrame = ({
  title,
  lead,
  action,
  backHref = '/prototype',
  backLabel = 'Start a session',
  wide,
  children,
}: {
  title: ReactNode
  lead?: ReactNode
  /** The one thing to do here. Stays on screen while the page scrolls. */
  action?: ReactNode
  backHref?: string
  backLabel?: string
  /** For a page with two things to work on side by side. */
  wide?: boolean
  children: ReactNode
}) => {
  const router = useRouter()
  const { sessions } = useClinicContext()

  return (
    <main className='bg-background min-h-svh pb-24'>
      <div className='bg-background sticky top-0 z-30 flex min-h-20 flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3 md:px-10'>
        <Button
          asChild
          variant='ghost'
          className='text-muted-foreground -ml-3 h-11 px-3 text-base'
        >
          <Link href={backHref}>
            <ArrowLeft /> {backLabel}
          </Link>
        </Button>
        <LiveStrip
          sessions={sessions}
          onOpen={(id) => router.push(`/prototype?session=${id}`)}
        />
        <div className='ml-auto flex items-center gap-4'>
          {action}
          <AccountMenu />
        </div>
      </div>
      <div
        className={cn(
          'mx-auto flex w-full flex-col gap-12 px-6 pt-8 md:px-10',
          wide ? 'max-w-7xl' : 'max-w-5xl',
        )}
      >
        <header className='flex flex-col gap-3'>
          <h1 className='text-4xl leading-tight font-semibold tracking-tight text-balance break-words md:text-5xl [&_button]:-mx-1.5 [&_button]:px-1.5'>
            {title}
          </h1>
          {lead ? (
            <div className='text-muted-foreground max-w-[65ch] text-lg'>
              {lead}
            </div>
          ) : null}
        </header>
        {children}
      </div>
    </main>
  )
}

export default PageFrame
