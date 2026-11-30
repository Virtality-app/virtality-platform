import { describe, expect, it } from 'vitest'
import {
  addressablesCatalogFormSchema,
  IMMERSIVE_VIDEO_FILE_DEFAULTS,
  immersiveVideoFileFormSchema,
} from './immersive-video-forms'

const file = (name: string) => new File(['x'], name)
const messages = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message)

describe('immersiveVideoFileFormSchema', () => {
  it('accepts a bundle for the bundle kind with a blank ID', () => {
    expect(
      immersiveVideoFileFormSchema.safeParse({
        ...IMMERSIVE_VIDEO_FILE_DEFAULTS,
        file: file('forest.bundle'),
      }).success,
    ).toBe(true)
  })

  it('asks for a file, and for one matching the kind', () => {
    expect(
      messages(
        immersiveVideoFileFormSchema.safeParse(IMMERSIVE_VIDEO_FILE_DEFAULTS),
      ),
    ).toEqual(['Choose a file to upload'])
    expect(
      messages(
        immersiveVideoFileFormSchema.safeParse({
          ...IMMERSIVE_VIDEO_FILE_DEFAULTS,
          file: file('forest.mp4'),
        }),
      ),
    ).toEqual(["This file isn't a Unity AssetBundle. Pick a .bundle file."])
  })

  it('checks a typed Video ID', () => {
    const result = immersiveVideoFileFormSchema.safeParse({
      videoId: 'Forest Walk',
      kind: 'video',
      file: file('forest.mp4'),
    })
    expect(result.error?.issues[0]?.path).toEqual(['videoId'])
  })
})

describe('addressablesCatalogFormSchema', () => {
  it('asks for both files', () => {
    expect(messages(addressablesCatalogFormSchema.safeParse({}))).toEqual([
      'Choose the catalog file',
      'Choose the .hash file',
    ])
  })

  it('checks the extensions', () => {
    expect(
      messages(
        addressablesCatalogFormSchema.safeParse({
          catalog: file('catalog_1.hash'),
          hash: file('catalog_1.bin'),
        }),
      ),
    ).toEqual([
      'The catalog is a .bin or .json file',
      'The hash is a .hash file',
    ])
  })
})
