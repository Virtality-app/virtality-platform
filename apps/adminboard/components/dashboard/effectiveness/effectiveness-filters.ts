import { useEffectivenessReport } from '@virtality/react-query'
import { addDays, format } from 'date-fns'

export type EffectivenessReportData = NonNullable<
  ReturnType<typeof useEffectivenessReport>['data']
>

export type EffectivenessOwnerOption =
  EffectivenessReportData['ownerOptions'][number]

export const MIN_WINDOW_DAYS = 3
export const ALL_OWNERS_VALUE = 'all'
const UNKNOWN_OWNER_VALUE = '__unknown_owner__'

export const ownerSelectValue = (userId: string | null): string =>
  userId === null ? UNKNOWN_OWNER_VALUE : userId

export const ownerFilterFromSelectValue = (
  value: string,
): string | null | undefined => {
  if (value === ALL_OWNERS_VALUE) {
    return undefined
  }
  if (value === UNKNOWN_OWNER_VALUE) {
    return null
  }
  return value
}

export const getDefaultRange = (): { from: Date; to: Date } => {
  const to = new Date()
  to.setHours(0, 0, 0, 0)
  const from = addDays(to, -29)
  return { from, to }
}

export const formatDateRangeLabel = (from: Date, to: Date): string =>
  `${format(from, 'dd/MM')} - ${format(to, 'dd/MM')}`
