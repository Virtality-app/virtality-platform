// PROTOTYPE: throwaway. Follows an element on screen by its `data-tour`.
import { useMemo } from 'react'
import { useTourTarget } from '@/components/guided-tour/use-tour-target'
import type { TourStep } from '@/lib/guided-tour'
import type { Box } from './types'

export function useBox(target: string): Box | null {
  const steps = useMemo<TourStep[]>(
    () => [{ target, advance: { on: 'event' } }],
    [target],
  )
  return useTourTarget(steps, 0)?.rect ?? null
}
