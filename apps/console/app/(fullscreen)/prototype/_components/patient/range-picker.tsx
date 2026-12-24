// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { SessionDatePicker } from '@/app/(app)/patients/[patientId]/profile/_components/session-date-picker'
import { getSessionCalendarDays } from '@/lib/session-date-range'
import type { ExtendedPatientSession } from '@/types/models'
import Choices from '../shared/choices'
import type { RangeChoice, SessionRange } from './use-session-range'

const OPTIONS: { value: RangeChoice; label: string }[] = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: 'all', label: 'All' },
  { value: 'dates', label: 'Choose dates' },
]

const RangePicker = ({
  range,
  sessions,
}: {
  range: SessionRange
  sessions: ExtendedPatientSession[]
}) => {
  const { choice, dates, setDates, pick } = range
  const sessionDays = getSessionCalendarDays(sessions)
  const today = new Date()

  return (
    <div className='flex flex-col gap-4'>
      <Choices
        label='Which sessions'
        options={OPTIONS}
        value={choice}
        onPick={pick}
      />
      {choice === 'dates' ? (
        <div className='flex flex-wrap gap-4'>
          <SessionDatePicker
            label='From'
            selected={dates.startDate}
            onSelect={(startDate) => setDates({ ...dates, startDate })}
            isDateDisabled={(date) => date > dates.endDate || date > today}
            sessionDays={sessionDays}
          />
          <SessionDatePicker
            label='To'
            selected={dates.endDate}
            onSelect={(endDate) => setDates({ ...dates, endDate })}
            isDateDisabled={(date) => date < dates.startDate || date > today}
            sessionDays={sessionDays}
          />
        </div>
      ) : null}
    </div>
  )
}

export default RangePicker
