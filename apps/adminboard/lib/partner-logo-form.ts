import { z } from 'zod/v4'
import {
  DEFAULT_PARTNER_LOGO_CATEGORY,
  PARTNER_LOGO_CATEGORIES,
} from './partner-logos'

/** One Partner Logo: a Bucket image, its alt text and its list. */
export const partnerLogoFormSchema = z.object({
  objectKey: z.string().min(1, { error: 'Pick or upload an image' }),
  alt: z
    .string()
    .trim()
    .min(1, { error: 'Describe the logo for screen readers' }),
  category: z.enum(PARTNER_LOGO_CATEGORIES),
})

export type PartnerLogoFormValues = z.input<typeof partnerLogoFormSchema>

/**
 * Add Partner Logo also stages files to upload and can stay open for the
 * next logo. Files are checked when Upload is pressed, not on Save.
 */
export const addPartnerLogoFormSchema = partnerLogoFormSchema.extend({
  files: z.array(z.custom<File>((value) => value instanceof File)),
  addAnother: z.boolean(),
})

export type AddPartnerLogoFormValues = z.input<typeof addPartnerLogoFormSchema>

export const ADD_PARTNER_LOGO_DEFAULTS: AddPartnerLogoFormValues = {
  objectKey: '',
  alt: '',
  category: DEFAULT_PARTNER_LOGO_CATEGORY,
  files: [],
  addAnother: false,
}
