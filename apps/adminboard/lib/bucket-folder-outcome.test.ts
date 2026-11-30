import { describe, expect, it } from 'vitest'
import { bucketFolderOutcomeToast } from './bucket-folder-outcome'

const result = (objectKey: string) => ({ objectKey })

describe('bucketFolderOutcomeToast', () => {
  it('reports success when every object succeeded', () => {
    expect(
      bucketFolderOutcomeToast('Deleted', {
        sourcePrefix: 'images/',
        objectCount: 2,
        successes: [result('images/a.png'), result('images/b.png')],
        failures: [],
      } as never),
    ).toEqual({ kind: 'success', message: 'Deleted 2 objects in images/' })
  })

  it('names the first failed objects and counts the rest', () => {
    expect(
      bucketFolderOutcomeToast('Moved', {
        sourcePrefix: 'old/',
        objectCount: 5,
        successes: [result('old/a')],
        failures: ['old/b', 'old/c', 'old/d', 'old/e'].map(result),
      } as never),
    ).toEqual({
      kind: 'warning',
      message: 'Moved 1 of 5 objects in old/',
      description: 'Failed: old/b, old/c, old/d and 1 more',
    })
  })
})
