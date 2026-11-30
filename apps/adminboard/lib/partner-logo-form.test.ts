import { describe, expect, it } from 'vitest'
import {
  ADD_PARTNER_LOGO_DEFAULTS,
  addPartnerLogoFormSchema,
  partnerLogoFormSchema,
} from './partner-logo-form'

describe('partnerLogoFormSchema', () => {
  it('trims the alt text', () => {
    expect(
      partnerLogoFormSchema.parse({
        objectKey: 'marketing/logos/a.png',
        alt: ' Clinic A ',
        category: 'clinical',
      }),
    ).toEqual({
      objectKey: 'marketing/logos/a.png',
      alt: 'Clinic A',
      category: 'clinical',
    })
  })

  it('asks for an image and alt text', () => {
    const result = addPartnerLogoFormSchema.safeParse(ADD_PARTNER_LOGO_DEFAULTS)
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Pick or upload an image',
      'Describe the logo for screen readers',
    ])
  })
})
