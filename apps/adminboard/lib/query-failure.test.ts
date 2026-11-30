import { describe, expect, it, vi } from 'vitest'
import { toQueryFailure } from './query-failure'

describe('toQueryFailure', () => {
  it('is null while the query has not failed', () => {
    expect(
      toQueryFailure({
        isError: false,
        error: null,
        refetch: vi.fn(),
        isRefetching: false,
      }),
    ).toBeNull()
  })

  it('carries the error and retries by refetching', () => {
    const refetch = vi.fn()
    const error = new Error('Network down')
    const failure = toQueryFailure({
      isError: true,
      error,
      refetch,
      isRefetching: true,
    })

    expect(failure?.error).toBe(error)
    expect(failure?.isRetrying).toBe(true)
    failure?.retry()
    expect(refetch).toHaveBeenCalledOnce()
  })
})
