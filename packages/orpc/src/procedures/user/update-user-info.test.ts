import { call } from '@orpc/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CDN_URL } from '@virtality/shared/types'
import { createInMemoryPrisma } from '../../testing/in-memory-prisma.ts'

const auth = vi.hoisted(() => ({ updateUser: vi.fn() }))
vi.mock('@virtality/auth', () => ({ auth: { api: auth } }))

import { updateUserInfo } from './update-user-info.ts'

const OWN = `${CDN_URL}/AAAAAAAAAAAA_user.png`
const s3 = { uploadFile: vi.fn(), deleteFile: vi.fn() }

beforeEach(() => {
  vi.clearAllMocks()
  s3.uploadFile.mockResolvedValue({})
})

const update = async (stored: string | null, image?: File | string | null) => {
  const user = { id: 'u1', name: 'Test', email: 'a@b.test', image: stored }
  const { prisma, snapshot } = createInMemoryPrisma({ user: [user] })
  await call(
    updateUserInfo,
    { name: 'Test', phoneNumber: null, image },
    {
      context: {
        headers: new Headers(),
        user,
        session: { id: 's1' },
        prisma,
        s3,
      } as never,
    },
  )
  return (snapshot().user as { image: string | null }[])[0]!.image
}

describe('updateUserInfo photo', () => {
  it('deletes its own photo when removed', async () => {
    expect(await update(OWN)).toBeNull()
    expect(s3.deleteFile).toHaveBeenCalledWith({
      Key: 'AAAAAAAAAAAA_user.png',
    })
  })

  it.each([
    'exercises/squat.mp4',
    `${CDN_URL}/exercises/squat.mp4`,
    `${CDN_URL}/BBBBBBBBBBBB_patient.png`,
    'https://lh3.example.test/avatar',
  ])('never deletes %s, set through the auth route', async (stored) => {
    expect(await update(stored)).toBeNull()
    expect(s3.deleteFile).not.toHaveBeenCalled()
  })

  it('keeps the photo when the form sends its URL back', async () => {
    expect(await update(OWN, 'exercises/squat.mp4')).toBe(OWN)
    expect(s3.deleteFile).not.toHaveBeenCalled()
    expect(auth.updateUser.mock.calls[0]![0].body).toEqual({ name: 'Test' })
  })

  it('replaces the photo and tells the session', async () => {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    const image = await update(OWN, new File([new Uint8Array(png)], 'a'))
    expect(image).toMatch(/\/[a-zA-Z0-9]{12}_user\.png$/)
    expect(auth.updateUser.mock.calls[0]![0].body.image).toBe(image)
    expect(s3.deleteFile).toHaveBeenCalledTimes(1)
  })
})
