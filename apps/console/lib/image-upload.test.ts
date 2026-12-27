import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IMAGE_UPLOAD_MAX_BYTES } from '@virtality/shared/types'
import { acceptImageFile } from './image-upload'

const mocks = vi.hoisted(() => ({ error: vi.fn() }))
vi.mock('@/lib/notify', () => ({ notify: { error: mocks.error } }))

const file = (type: string, size = 10) =>
  ({ type, size }) as Pick<File, 'type' | 'size'> as File

beforeEach(() => mocks.error.mockClear())

describe('acceptImageFile', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('takes %s', (type) => {
    expect(acceptImageFile(file(type, IMAGE_UPLOAD_MAX_BYTES))).toBe(true)
    expect(mocks.error).not.toHaveBeenCalled()
  })

  it.each([
    ['image/gif', 10],
    ['image/heic', 10],
    ['', 10],
    ['image/png', IMAGE_UPLOAD_MAX_BYTES + 1],
  ])('refuses %s of %i bytes and says why', (type, size) => {
    expect(acceptImageFile(file(type, size))).toBe(false)
    expect(mocks.error).toHaveBeenCalledOnce()
  })
})
