import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { watchFailedSaves } from './failed-save-toast'

const mocks = vi.hoisted(() => ({ error: vi.fn() }))
vi.mock('@/lib/notify', () => ({ notify: { error: mocks.error } }))

beforeEach(() => mocks.error.mockClear())

const save = async (path: string[], outcome: () => Promise<unknown>) => {
  const client = new QueryClient()
  const stop = watchFailedSaves(client)
  await client
    .getMutationCache()
    .build(client, {
      mutationKey: [path, { type: 'mutation' }],
      mutationFn: outcome,
      retry: 1,
      retryDelay: 0,
    })
    .execute(undefined)
    .catch(() => {})
  stop()
}
const fails = (code?: string) => () =>
  Promise.reject(Object.assign(new Error('failed'), { code }))

describe('watchFailedSaves', () => {
  it.each([
    ['patient', 'delete'],
    ['patientSession', 'update'],
    ['reusableProgram', 'create'],
    ['somethingNew', 'save'],
  ])('toasts once, after retries, when %s.%s fails', async (...path) => {
    await save(path, fails())
    expect(mocks.error).toHaveBeenCalledOnce()
    expect(mocks.error).toHaveBeenCalledWith(
      { key: 'toast.saveFailed' },
      { toastId: 'save-failed' },
    )
  })

  it('stays quiet when the save works, or works on a retry', async () => {
    await save(['patient', 'delete'], async () => 'ok')
    let tries = 0
    await save(['patient', 'delete'], async () => {
      if (tries++ === 0) throw new Error('blip')
    })
    expect(mocks.error).not.toHaveBeenCalled()
  })

  it('leaves saves that report their own errors alone', async () => {
    await save(['user', 'updateInfo'], fails())
    await save(['patientSession', 'startGame'], fails('FORBIDDEN'))
    expect(mocks.error).not.toHaveBeenCalled()
    await save(['patientSession', 'startGame'], fails('TIMEOUT'))
    expect(mocks.error).toHaveBeenCalledOnce()
  })
})
