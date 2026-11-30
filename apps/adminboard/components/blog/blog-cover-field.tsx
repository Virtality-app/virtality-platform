'use client'

import { BucketObjectPickerDialog } from '@/components/email/bucket-object-picker-dialog'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form'
import type { BlogPostEditorValues } from '@/lib/blog-post-editor-form'
import { bucketCdnUrl } from '@virtality/shared/utils'
import Image from 'next/image'
import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

/** The cover image from the Bucket, and how far down its focus sits. */
export function BlogCoverField() {
  const { control, setValue } = useFormContext<BlogPostEditorValues>()
  const [cover, coverFocusY] = useWatch({
    control,
    name: ['cover', 'coverFocusY'],
  })
  const [pickerOpen, setPickerOpen] = useState(false)

  const setCover = (next: string) =>
    setValue('cover', next, { shouldDirty: true })

  return (
    <div className='space-y-3'>
      <FormField control={control} name='cover' label='Cover'>
        {(field) => (
          <div id={field.id} className='flex flex-wrap gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => setPickerOpen(true)}
            >
              Choose from bucket
            </Button>
            {cover ? (
              <Button
                type='button'
                variant='ghost'
                onClick={() => setCover('')}
              >
                Clear
              </Button>
            ) : null}
          </div>
        )}
      </FormField>
      {cover ? (
        <div className='relative aspect-video overflow-hidden rounded-md border bg-slate-100'>
          <Image
            src={cover}
            alt='Cover preview'
            fill
            unoptimized
            className='object-cover'
            style={{ objectPosition: `center ${coverFocusY}%` }}
          />
        </div>
      ) : null}
      <FormField
        control={control}
        name='coverFocusY'
        label={`Cover focus (${coverFocusY})`}
      >
        {(field) => (
          <input
            id={field.id}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            type='range'
            min={0}
            max={100}
            value={field.value}
            className='w-full'
            onChange={(event) => field.onChange(Number(event.target.value))}
          />
        )}
      </FormField>

      <BucketObjectPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        objectKind='image'
        onSelect={(objectKey) => {
          setCover(bucketCdnUrl(objectKey))
          setPickerOpen(false)
        }}
      />
    </div>
  )
}
