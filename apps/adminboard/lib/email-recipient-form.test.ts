import { describe, expect, it } from 'vitest'
import {
  emailOptOutFormSchema,
  emailRecipientFormSchema,
} from './email-recipient-form'

const messages = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message)

describe('emailRecipientFormSchema', () => {
  it('trims the address before checking it', () => {
    expect(emailRecipientFormSchema.parse({ email: ' a@b.co ' })).toEqual({
      email: 'a@b.co',
    })
  })

  it('asks for an address, then for a valid one', () => {
    expect(
      messages(emailRecipientFormSchema.safeParse({ email: '  ' })),
    ).toEqual(['Enter an email address'])
    expect(
      messages(emailRecipientFormSchema.safeParse({ email: 'person@' })),
    ).toEqual(['Enter a valid email address'])
  })
})

describe('emailOptOutFormSchema', () => {
  it('turns an empty note into null', () => {
    expect(
      emailOptOutFormSchema.parse({ email: 'a@b.co', scope: 'all', note: ' ' }),
    ).toEqual({ email: 'a@b.co', scope: 'all', note: null })
  })

  it('keeps a written note, trimmed', () => {
    expect(
      emailOptOutFormSchema.parse({
        email: 'a@b.co',
        scope: 'product-news',
        note: ' via support ',
      }).note,
    ).toBe('via support')
  })
})
