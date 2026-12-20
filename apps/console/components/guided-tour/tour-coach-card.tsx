'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Loader2, MousePointerClick } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import {
  coachCardPosition,
  type CoachTourId,
  type Rect,
  type TourStep,
} from '@/lib/guided-tour'

// Stops a dialog under the tour from treating clicks on this card as clicks outside it.
const SHIELDED_EVENTS = ['pointerdown', 'mousedown', 'touchstart', 'focusin']

// A clinician still on the same click step after this long gets a nudge.
const HINT_DELAY_MS = 10_000

/**
 * Explains the current step next to the highlighted element. While the
 * element has not appeared yet it waits in the bottom-right corner; a step
 * with nothing to highlight can sit in the middle of the screen instead.
 */
const TourCoachCard = ({
  tourId,
  step,
  isLast,
  rect,
  onNext,
  onEnd,
  centered = false,
  wide = false,
  media,
  note,
  endLabel,
  waitingLabel,
}: {
  tourId: CoachTourId
  step: TourStep
  isLast: boolean
  rect: Rect | null
  onNext: () => void
  onEnd: () => void
  /** With no element to highlight, sit in the middle of the screen. */
  centered?: boolean
  /** Room for media, such as a video. */
  wide?: boolean
  /** Shown under the step's text: a video or a picture. */
  media?: ReactNode
  /** A line above the step's text, such as why the tour went back a step. */
  note?: ReactNode
  /** In place of End tour, such as Skip. */
  endLabel?: string
  /** What an `event` step waits for. */
  waitingLabel?: string
}) => {
  const { t } = useClientT('layout')
  const ref = useRef<HTMLElement>(null)
  const [size, setSize] = useState({ width: 320, height: 160 })
  const [hintFor, setHintFor] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setHintFor(step.target), HINT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [step.target])

  const showHint = hintFor === step.target

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const { width, height } = el.getBoundingClientRect()
      setSize({ width, height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)

    const stop = (event: Event) => event.stopPropagation()
    for (const name of SHIELDED_EVENTS) el.addEventListener(name, stop)
    return () => {
      observer.disconnect()
      for (const name of SHIELDED_EVENTS) el.removeEventListener(name, stop)
    }
  }, [])

  const position = rect
    ? coachCardPosition(
        rect,
        size,
        {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        step.placement,
      )
    : undefined

  return (
    <aside
      ref={ref}
      aria-label={t('tour.label')}
      aria-live='polite'
      style={position}
      className={cn(
        'bg-popover text-popover-foreground pointer-events-auto fixed z-60 w-80 max-w-[calc(100vw-2rem)] rounded-xl border p-4 shadow-lg transition-[top,left] duration-200',
        wide && 'w-xl',
        !position &&
          (centered
            ? 'top-1/2 left-1/2 max-h-[calc(100vh-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto'
            : 'right-4 bottom-4'),
      )}
    >
      <p className='text-vital-blue-700 dark:text-vital-blue-400 text-xs font-medium'>
        {t(`tour.${tourId}.title`)}
      </p>
      {note ? (
        <p role='status' className='mt-2 text-sm font-medium'>
          {note}
        </p>
      ) : null}
      <p className='mt-1 font-semibold'>
        {t(`tour.${tourId}.steps.${step.target}.title`)}
      </p>
      <p className='text-muted-foreground mt-1 text-sm'>
        {t(`tour.${tourId}.steps.${step.target}.body`)}
      </p>
      {media ? <div className='mt-3'>{media}</div> : null}
      <div className='mt-3 flex items-center justify-between gap-2'>
        <Button variant='ghost' size='sm' onClick={onEnd}>
          {endLabel ?? t('tour.end')}
        </Button>
        {step.advance.on === 'event' ? (
          <span className='text-muted-foreground flex items-center gap-1.5 text-xs'>
            <Loader2 className='size-4 animate-spin' aria-hidden />
            {waitingLabel ?? t('tour.waiting')}
          </span>
        ) : step.advance.on === 'next' ? (
          <Button variant='primary' size='sm' onClick={onNext}>
            {isLast ? t('tour.done') : t('tour.next')}
          </Button>
        ) : !rect ? (
          <span className='text-muted-foreground text-xs'>
            {t('tour.waiting')}
          </span>
        ) : showHint ? (
          <span className='text-muted-foreground animate-in fade-in flex items-center gap-1.5 text-xs'>
            <MousePointerClick className='size-4' />
            {t('tour.clickHighlight')}
          </span>
        ) : null}
      </div>
    </aside>
  )
}

export default TourCoachCard
