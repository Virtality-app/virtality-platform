'use client'

import { Input } from '@virtality/ui/components/input'
import { Label } from '@virtality/ui/components/label'
import type { BlogPostKind } from '@virtality/shared/types'
import { BLOG_KIND_LABELS } from '@/lib/blog'

type BlogKindFieldsProps = {
  kind: BlogPostKind
  eventDate: string
  location: string
  onChange: (
    patch: Partial<{ kind: BlogPostKind; eventDate: string; location: string }>,
  ) => void
}

/** Where the post appears, plus the event fields that only News shows. */
export function BlogKindFields({
  kind,
  eventDate,
  location,
  onChange,
}: BlogKindFieldsProps) {
  return (
    <div className='space-y-4 rounded-md border p-4'>
      <div className='space-y-2'>
        <Label htmlFor='blog-kind'>Shows on</Label>
        <select
          id='blog-kind'
          className='border-input bg-background h-9 w-full rounded-md border px-3 text-sm'
          value={kind}
          onChange={(event) =>
            onChange({ kind: event.target.value as BlogPostKind })
          }
        >
          {(Object.keys(BLOG_KIND_LABELS) as BlogPostKind[]).map((value) => (
            <option key={value} value={value}>
              {BLOG_KIND_LABELS[value]}
            </option>
          ))}
        </select>
        <p className='text-muted-foreground text-xs'>
          Takes effect when you publish. The old link redirects to the new page.
        </p>
      </div>

      {kind === 'news' ? (
        <div className='grid gap-4 sm:grid-cols-2'>
          <div className='space-y-2'>
            <Label htmlFor='blog-event-date'>Event date (optional)</Label>
            <Input
              id='blog-event-date'
              type='date'
              value={eventDate}
              onChange={(event) => onChange({ eventDate: event.target.value })}
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='blog-location'>Location (optional)</Label>
            <Input
              id='blog-location'
              placeholder='Athens, GR'
              value={location}
              onChange={(event) => onChange({ location: event.target.value })}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
