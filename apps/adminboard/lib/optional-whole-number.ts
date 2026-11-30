import { z } from 'zod/v4'

/**
 * A text field holding an optional whole number of at least 1. Empty
 * becomes null; anything else must be a whole number.
 */
export const optionalWholeNumberField = (message: string) =>
  z
    .string()
    .trim()
    .refine((text) => text === '' || /^[1-9]\d*$/.test(text), {
      error: message,
    })
    .transform((text) => (text === '' ? null : Number(text)))
