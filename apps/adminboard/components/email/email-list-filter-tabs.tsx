'use client'

import { Button } from '@/components/ui/button'
import type { EmailListFilter } from '@/lib/email-list-items'

const FILTERS: { id: EmailListFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'drafts', label: 'Drafts' },
  { id: 'sent', label: 'Sent' },
  { id: 'archived', label: 'Archived' },
]

type EmailListFilterTabsProps = {
  value: EmailListFilter
  counts: Record<EmailListFilter, number>
  onChange: (filter: EmailListFilter) => void
}

/** All, Drafts, Sent and Archived, each with its count. */
export const EmailListFilterTabs = ({
  value,
  counts,
  onChange,
}: EmailListFilterTabsProps) => (
  <div className='flex flex-wrap items-center gap-1'>
    {FILTERS.map((option) => (
      <Button
        key={option.id}
        type='button'
        size='sm'
        variant={value === option.id ? 'secondary' : 'ghost'}
        aria-pressed={value === option.id}
        onClick={() => onChange(option.id)}
      >
        {option.label}
        <span className='text-muted-foreground ml-1.5 font-mono text-xs tabular-nums'>
          {counts[option.id]}
        </span>
      </Button>
    ))}
  </div>
)
