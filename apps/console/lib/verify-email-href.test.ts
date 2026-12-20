import { describe, expect, it } from 'vitest'
import { verifyEmailHref } from './verify-email-href'

describe('verifyEmailHref', () => {
  it('encodes the email', () => {
    expect(verifyEmailHref('ana+1@clinic.test')).toBe(
      '/verify-email?email=ana%2B1%40clinic.test',
    )
  })

  it('marks the "not sent" state', () => {
    expect(verifyEmailHref('ana@clinic.test', { notSent: true })).toBe(
      '/verify-email?email=ana%40clinic.test&not_sent=1',
    )
  })
})
