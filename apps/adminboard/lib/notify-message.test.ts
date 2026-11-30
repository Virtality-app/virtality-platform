import { describe, expect, it } from 'vitest'
import { failureReason } from './notify-message'

describe('failureReason', () => {
  it('uses the error message as the reason', () => {
    expect(
      failureReason('Failed to save audience', new Error('Name is taken')),
    ).toBe('Name is taken')
  })

  it('accepts a plain string error', () => {
    expect(failureReason('Failed to publish', 'Catalog is locked')).toBe(
      'Catalog is locked',
    )
  })

  it('is empty when there is no error or no message', () => {
    expect(failureReason('Failed to publish', undefined)).toBeUndefined()
    expect(failureReason('Failed to publish', new Error('  '))).toBeUndefined()
    expect(failureReason('Failed to publish', { code: 500 })).toBeUndefined()
  })

  it('is empty when the message repeats the title', () => {
    expect(
      failureReason('Failed to publish', new Error('Failed to publish')),
    ).toBeUndefined()
  })
})
