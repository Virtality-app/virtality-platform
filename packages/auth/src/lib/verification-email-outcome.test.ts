import { describe, expect, it } from 'vitest'
import { APIError } from 'better-auth/api'
import { VERIFICATION_EMAIL_NOT_SENT } from '@virtality/shared/types'
import {
  assertVerificationEmailSent,
  recordVerificationEmailFailure,
} from './verification-email-outcome.ts'

const request = () => new Request('http://localhost/api/v1/auth/sign-up/email')

const afterHook = (path: string, req?: Request, returned?: unknown) => ({
  path,
  request: req,
  context: { returned: returned ?? { token: null, user: { id: 'u1' } } },
})

function thrown(fn: () => void): APIError {
  try {
    fn()
  } catch (error) {
    if (error instanceof APIError) return error
    throw error
  }
  throw new Error('expected an APIError')
}

describe('assertVerificationEmailSent', () => {
  it('lets sign-up succeed when the email went out', () => {
    expect(() =>
      assertVerificationEmailSent(afterHook('/sign-up/email', request())),
    ).not.toThrow()
  })

  it('turns a sign-up whose email failed into an error the person sees', () => {
    const req = request()
    recordVerificationEmailFailure(req)

    const error = thrown(() =>
      assertVerificationEmailSent(afterHook('/sign-up/email', req)),
    )
    expect(error.statusCode).toBe(502)
    expect(error.body?.code).toBe(VERIFICATION_EMAIL_NOT_SENT)
    expect(error.body?.message).toMatch(/account was created/)
  })

  it('turns a failed Resend into an error', () => {
    const req = request()
    recordVerificationEmailFailure(req)

    const error = thrown(() =>
      assertVerificationEmailSent(afterHook('/send-verification-email', req)),
    )
    expect(error.body?.code).toBe(VERIFICATION_EMAIL_NOT_SENT)
    expect(error.body?.message).not.toMatch(/account was created/)
  })

  it('only affects the request whose email failed', () => {
    recordVerificationEmailFailure(request())
    expect(() =>
      assertVerificationEmailSent(afterHook('/sign-up/email', request())),
    ).not.toThrow()
  })

  it('leaves other paths alone', () => {
    const req = request()
    recordVerificationEmailFailure(req)
    expect(() =>
      assertVerificationEmailSent(afterHook('/change-email', req)),
    ).not.toThrow()
  })

  it('keeps an earlier error, such as a refused password', () => {
    const req = request()
    recordVerificationEmailFailure(req)
    const refused = new APIError('BAD_REQUEST', { message: 'Weak password' })
    expect(() =>
      assertVerificationEmailSent(afterHook('/sign-up/email', req, refused)),
    ).not.toThrow()
  })

  it('records nothing for a call from server code', () => {
    recordVerificationEmailFailure(undefined)
    expect(() =>
      assertVerificationEmailSent(afterHook('/sign-up/email', undefined)),
    ).not.toThrow()
  })
})
