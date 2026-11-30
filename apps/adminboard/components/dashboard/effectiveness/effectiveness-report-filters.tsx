'use client'

import { EFFECTIVENESS_REPORT_COPY } from '@/lib/effectiveness-report-copy'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'
import { type DateRange } from 'react-day-picker'
import {
  ALL_OWNERS_VALUE,
  MIN_WINDOW_DAYS,
  formatDateRangeLabel,
  ownerSelectValue,
  type EffectivenessOwnerOption,
} from './effectiveness-filters'

type EffectivenessReportFiltersProps = {
  ownerOptions: EffectivenessOwnerOption[]
  selectedOwner: string
  onOwnerChange: (value: string) => void
  range: { from: Date; to: Date }
  onRangeChange: (range: { from: Date; to: Date }) => void
}

/** Owner filter and date range for the Adoption & Engagement report. */
export function EffectivenessReportFilters({
  ownerOptions,
  selectedOwner,
  onOwnerChange,
  range,
  onRangeChange,
}: EffectivenessReportFiltersProps) {
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [pickerRange, setPickerRange] = useState<DateRange | undefined>(range)

  const applyPickerRange = () => {
    if (!pickerRange?.from || !pickerRange.to) {
      return
    }
    const from = new Date(pickerRange.from)
    const to = new Date(pickerRange.to)
    from.setHours(0, 0, 0, 0)
    to.setHours(0, 0, 0, 0)
    onRangeChange({ from, to })
    setPopoverOpen(false)
  }

  return (
    <div className='flex flex-col gap-2 sm:flex-row sm:items-end'>
      <div className='flex flex-col gap-1.5'>
        <label
          htmlFor='owner-filter'
          className='text-muted-foreground text-xs font-medium'
        >
          {EFFECTIVENESS_REPORT_COPY.ownerFilterLabel}
        </label>
        <Select value={selectedOwner} onValueChange={onOwnerChange}>
          <SelectTrigger id='owner-filter' className='min-w-55 justify-between'>
            <SelectValue placeholder='All owners' />
          </SelectTrigger>
          <SelectContent align='end'>
            <SelectItem value={ALL_OWNERS_VALUE}>All owners</SelectItem>
            {ownerOptions.map((option) => (
              <SelectItem
                key={ownerSelectValue(option.userId)}
                value={ownerSelectValue(option.userId)}
              >
                {option.userLabel}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Popover
        open={popoverOpen}
        onOpenChange={(open) => {
          setPopoverOpen(open)
          if (open) {
            setPickerRange(range)
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button variant='outline' className='min-w-45 justify-start'>
            <CalendarIcon className='size-4' />
            {formatDateRangeLabel(range.from, range.to)}
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-112.5 p-0' align='end'>
          <Calendar
            mode='range'
            defaultMonth={range.from}
            selected={pickerRange}
            onSelect={setPickerRange}
            min={MIN_WINDOW_DAYS - 1}
            showOutsideDays={false}
            numberOfMonths={2}
            className='w-full'
            disabled={(date) =>
              date > new Date() || date < new Date('1900-01-01')
            }
          />
          <div className='flex justify-end border-t p-3'>
            <Button
              size='sm'
              onClick={applyPickerRange}
              disabled={!pickerRange?.from || !pickerRange.to}
            >
              Apply
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
