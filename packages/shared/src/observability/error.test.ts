import { describe, expect, it } from 'vitest'
import { describeError } from './error.ts'

describe('describeError', () => {
  it('splits an error into flat fields', () => {
    const error = Object.assign(new TypeError('boom'), { code: 'P2002' })
    expect(describeError(error)).toEqual({
      errorName: 'TypeError',
      errorMessage: 'boom',
      errorCode: 'P2002',
      errorStack: expect.stringContaining('TypeError: boom'),
      errorCause: undefined,
    })
  })

  it('names the class when the error does not name itself', () => {
    class StripeCardError extends Error {}
    expect(describeError(new StripeCardError('declined')).errorName).toBe(
      'StripeCardError',
    )
  })

  it('takes the code and the reason from the cause', () => {
    const refused = Object.assign(new Error('connect ECONNREFUSED'), {
      code: 'ECONNREFUSED',
    })
    const addresses = new AggregateError([refused], '')
    const error = new TypeError('fetch failed', { cause: addresses })
    expect(describeError(error)).toMatchObject({
      errorMessage: 'fetch failed',
      errorCode: 'ECONNREFUSED',
      errorCause: 'AggregateError:  < Error: connect ECONNREFUSED',
    })
  })

  it('ends on an error that causes itself', () => {
    const error = new Error('loop')
    error.cause = error
    expect(describeError(error).errorCause).toBe(
      'Error: loop < Error: loop < Error: loop',
    )
  })

  it.each([
    ['text', 'text'],
    [{ status: 500 }, '{"status":500}'],
    [undefined, 'undefined'],
    [5n, '5'],
  ])('accepts a thrown %s', (thrown, errorMessage) => {
    expect(describeError(thrown)).toEqual({ errorMessage })
  })
})
