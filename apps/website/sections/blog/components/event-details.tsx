import { CalendarDays, MapPin } from 'lucide-react'
import { formatPostDate } from '../lib/format'

type EventDetailsProps = {
  eventDate?: string
  location?: string
}

/** News page rail: when and where the event was. */
const EventDetails = ({ eventDate, location }: EventDetailsProps) => (
  <dl className='space-y-2 text-sm text-slate-700 dark:text-slate-300'>
    {eventDate ? (
      <div className='flex items-start gap-2'>
        <dt className='sr-only'>Event date</dt>
        <CalendarDays className='text-vital-blue-700 mt-0.5 size-4 shrink-0' />
        <dd>{formatPostDate(eventDate)}</dd>
      </div>
    ) : null}
    {location ? (
      <div className='flex items-start gap-2'>
        <dt className='sr-only'>Location</dt>
        <MapPin className='text-vital-blue-700 mt-0.5 size-4 shrink-0' />
        <dd>{location}</dd>
      </div>
    ) : null}
  </dl>
)

export default EventDetails
