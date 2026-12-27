import { call } from '@orpc/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CDN_URL, IMAGE_UPLOAD_MAX_BYTES } from '@virtality/shared/types'
import { bugReport } from './procedures/bug-report.ts'
import { patient } from './procedures/patient.ts'
import { createInMemoryPrisma } from './testing/in-memory-prisma.ts'

const t0 = new Date('2026-11-01T09:00:00Z')
const OWN_PHOTO = `${CDN_URL}/AAAAAAAAAAAA_patient.png`
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

const s3 = { uploadFile: vi.fn(), deleteFile: vi.fn() }
const storage: string[] = []

beforeEach(() => {
  vi.clearAllMocks()
  storage.length = 0
  s3.uploadFile.mockImplementation(async ({ Key }: { Key: string }) => {
    storage.push(`upload ${Key}`)
    return {}
  })
  s3.deleteFile.mockImplementation(async ({ Key }: { Key: string }) => {
    storage.push(`delete ${Key}`)
    return {}
  })
})

const fields = {
  id: 'p1',
  name: 'Test Patient',
  email: null,
  phone: null,
  dob: null,
  sex: null,
  weight: null,
  height: null,
  occupation: null,
  language: 'English' as const,
  createdAt: t0,
  updatedAt: t0,
  deletedAt: null,
  pinnedAt: null,
}
const medicalHistory = {
  id: 'h1',
  patientId: 'p1',
  anamneses: null,
  complaints: null,
  expectations: null,
  diagnosis: null,
  nprs: null,
  bodyFront: null,
  bodyBack: null,
  deltas: null,
}

const setup = (storedImage?: string | null) => {
  const db = createInMemoryPrisma(
    storedImage === undefined
      ? {}
      : {
          patient: [{ ...fields, userId: 'u1', image: storedImage }],
          medicalHistory: [medicalHistory],
        },
  )
  const context = {
    headers: new Headers(),
    user: { id: 'u1', role: 'user' },
    session: { id: 's1' },
    prisma: db.prisma,
    s3,
  } as never
  const image = () =>
    (db.snapshot().patient as { image: string | null }[])[0]?.image
  return { context, image, db }
}

const input = (image: File | string | null | undefined) => ({
  data: { patient: { ...fields, image }, medicalHistory },
})
const photo = (bytes: BlobPart = JPEG, type = 'image/jpeg') =>
  new File([bytes], 'photo', { type })

const FOREIGN = [
  ['a bare key', 'exercises/squat.mp4'],
  ['another file on the CDN', `${CDN_URL}/exercises/squat.mp4`],
  ['a bare patient photo key', 'BBBBBBBBBBBB_patient.png'],
  ['a user avatar', `${CDN_URL}/BBBBBBBBBBBB_user.png`],
  ['a path that ends like a photo', `${CDN_URL}/x/BBBBBBBBBBBB_patient.png`],
  ['a trailing newline', `${OWN_PHOTO}\n`],
  ['another site', 'https://example.test/BBBBBBBBBBBB_patient.png'],
]

describe('patient photo text is never trusted', () => {
  it.each(FOREIGN)('does not store %s on create', async (_, value) => {
    const { context, image } = setup()
    await call(patient.create, input(value), { context })
    expect(image()).toBeNull()
  })

  it.each(FOREIGN)('does not store %s on update', async (_, value) => {
    const { context, image } = setup(OWN_PHOTO)
    await call(patient.update, input(value), { context })
    expect(image()).toBe(OWN_PHOTO)
    expect(storage).toEqual([])
  })

  it.each(FOREIGN)(
    'deletes nothing when %s is already stored',
    async (_, v) => {
      const removed = setup(v)
      await call(patient.update, input(null), { context: removed.context })
      expect(removed.image()).toBeNull()

      const deleted = setup(v)
      await call(patient.delete, { id: 'p1' }, { context: deleted.context })
      expect(storage).toEqual([])
    },
  )
})

describe('patient photo', () => {
  it('is deleted with the patient', async () => {
    const { context } = setup(OWN_PHOTO)
    await call(patient.delete, { id: 'p1' }, { context })
    expect(storage).toEqual(['delete AAAAAAAAAAAA_patient.png'])
  })

  it('is deleted when removed', async () => {
    const { context, image } = setup(OWN_PHOTO)
    await call(patient.update, input(null), { context })
    expect(image()).toBeNull()
    expect(storage).toEqual(['delete AAAAAAAAAAAA_patient.png'])
  })

  it('is stored in the form that can be deleted again', async () => {
    const { context, image } = setup()
    await call(patient.create, input(photo()), { context })
    expect(image()).toMatch(/^https:.*\/[a-zA-Z0-9]{12}_patient\.jpeg$/)
    await call(patient.delete, { id: 'p1' }, { context })
    expect(storage.at(-1)).toBe(`delete ${image2key(storage[0]!)}`)
  })

  it('is replaced only after the new one is saved', async () => {
    const { context, image } = setup(OWN_PHOTO)
    await call(patient.update, input(photo()), { context })
    expect(storage).toEqual([
      expect.stringMatching(/^upload .*_patient\.jpeg$/),
      'delete AAAAAAAAAAAA_patient.png',
    ])
    expect(image()).not.toBe(OWN_PHOTO)
  })

  it('survives a failed save, and the new file is cleaned up', async () => {
    const { context, db } = setup(OWN_PHOTO)
    vi.spyOn(
      (db.prisma as never as { patient: { update: () => Promise<unknown> } })
        .patient,
      'update',
    ).mockRejectedValue(new Error('db down'))
    await expect(
      call(patient.update, input(photo()), { context }),
    ).rejects.toThrow()
    expect(storage).toHaveLength(2)
    expect(storage[1]).toBe(`delete ${image2key(storage[0]!)}`)
  })

  it('is not saved when storage fails', async () => {
    s3.uploadFile.mockResolvedValue(null)
    const { context, image } = setup(OWN_PHOTO)
    await expect(
      call(patient.update, input(photo()), { context }),
    ).rejects.toThrow('Failed to store the image')
    expect(image()).toBe(OWN_PHOTO)
    expect(storage).toEqual([])
  })
})

const image2key = (entry: string) => entry.replace('upload ', '')

describe('image checks', () => {
  it('refuses a file whose bytes are not an image, whatever type it claims', async () => {
    const { context } = setup()
    await expect(
      call(patient.create, input(photo('<script>1</script>')), { context }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    expect(storage).toEqual([])
  })

  it('uses the real type, not the claimed one', async () => {
    const { context } = setup()
    await call(patient.create, input(photo(JPEG, 'text/html')), { context })
    expect(s3.uploadFile).toHaveBeenCalledWith(
      expect.objectContaining({ ContentType: 'image/jpeg' }),
    )
  })

  it('refuses a file over the size limit', async () => {
    const { context } = setup()
    const big = new Uint8Array(IMAGE_UPLOAD_MAX_BYTES + 1)
    big.set(JPEG)
    await expect(
      call(patient.create, input(photo(big)), { context }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    expect(storage).toEqual([])
  })
})

describe('bug report screenshots', () => {
  const report = (images: File[]) => ({
    title: 'Test',
    platform: 'web' as const,
    description: 'Test',
    images,
  })
  const contextWith = (create: () => Promise<unknown>) =>
    ({
      headers: new Headers(),
      user: { id: 'u1', role: 'user' },
      session: { id: 's1' },
      prisma: { bugReport: { create } },
      s3,
    }) as never

  it('saves the report with its uploaded screenshots', async () => {
    const create = vi.fn().mockResolvedValue({})
    await call(bugReport.create, report([photo(), photo()]), {
      context: contextWith(create),
    })
    const { data } = create.mock.calls[0]![0]
    expect(
      data.bugReportImage.create.map((row: { image: string }) => row.image),
    ).toEqual(storage.map(image2key))
    expect(storage).toHaveLength(2)
  })

  it('refuses a sixth screenshot or a fake one before saving anything', async () => {
    const create = vi.fn()
    const context = contextWith(create)
    await expect(
      call(bugReport.create, report(Array.from({ length: 6 }, () => photo())), {
        context,
      }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    await expect(
      call(bugReport.create, report([photo(), photo('nope')]), { context }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    expect(create).not.toHaveBeenCalled()
    expect(storage).toEqual([])
  })
})
