import { ORPCError } from '@orpc/server'
import { describe, expect, it } from 'vitest'
import { toUnexpectedError } from './unexpected-error.ts'

class PrismaClientKnownRequestError extends Error {}

describe('toUnexpectedError', () => {
  it('is a 500 that keeps the cause and the message', () => {
    const cause = new PrismaClientKnownRequestError('timed out')
    expect(toUnexpectedError('Customer action failed', cause)).toMatchObject({
      status: 500,
      message: 'Customer action failed: timed out',
      cause,
    })
  })

  it('stays a 400 for a refusal from our own code', () => {
    const error = toUnexpectedError(
      'Redeem failed',
      new Error('That is invalid'),
    )
    expect(error).toMatchObject({
      status: 400,
      message: 'Redeem failed: That is invalid',
    })
  })

  it('passes an API error through', () => {
    const error = new ORPCError('NOT_FOUND')
    expect(toUnexpectedError('x', error)).toBe(error)
  })
})
