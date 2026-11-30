import { describe, expect, it } from 'vitest'
import {
  MOSAIC_ADD_MEDIA_DEFAULTS,
  mosaicAddMediaFormSchema,
} from './mosaic-add-media-form'

const issues = (values: typeof MOSAIC_ADD_MEDIA_DEFAULTS) =>
  mosaicAddMediaFormSchema
    .safeParse(values)
    .error?.issues.map((issue) => [issue.path.join('.'), issue.message])

describe('mosaicAddMediaFormSchema', () => {
  it('needs at least one item', () => {
    expect(issues(MOSAIC_ADD_MEDIA_DEFAULTS)).toEqual([
      ['items', 'Pick or upload media first'],
    ])
  })

  it('needs alt text on each item and trims it', () => {
    const values = {
      ...MOSAIC_ADD_MEDIA_DEFAULTS,
      items: [
        { objectKey: 'a.png', mediaKind: 'image' as const, alt: ' Clinic ' },
        { objectKey: 'b.mp4', mediaKind: 'video' as const, alt: ' ' },
      ],
    }
    expect(issues(values)).toEqual([
      ['items.1.alt', 'Describe this media for screen readers'],
    ])
    expect(
      mosaicAddMediaFormSchema.parse({ ...values, items: [values.items[0]] })
        .items[0]?.alt,
    ).toBe('Clinic')
  })
})
