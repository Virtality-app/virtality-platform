import { describe, expect, it } from 'vitest'
import {
  folderMoveFormSchema,
  folderRenameFormSchema,
  objectMoveFormSchema,
  objectRenameFormSchema,
} from './bucket-target-form'

const messages = (result: {
  success: boolean
  error?: { issues: { message: string }[] }
}) => result.error?.issues.map((issue) => issue.message)

describe('bucket target forms', () => {
  it('renames an object within its folder', () => {
    expect(
      objectRenameFormSchema('images/a.png').parse({ target: ' b.png ' }),
    ).toEqual({ destination: 'images/b.png' })
  })

  it('asks for a filename and a different one', () => {
    const schema = objectRenameFormSchema('images/a.png')
    expect(messages(schema.safeParse({ target: '  ' }))).toEqual([
      'Enter a new filename',
    ])
    expect(messages(schema.safeParse({ target: 'a.png' }))).toEqual([
      'Enter a different filename',
    ])
  })

  it('passes on the shared key rules when moving an object', () => {
    expect(
      messages(objectMoveFormSchema('a.png').safeParse({ target: '/b.png' })),
    ).toEqual(['Object keys cannot start with a slash'])
  })

  it('normalises a folder move and renames a folder in place', () => {
    expect(
      folderMoveFormSchema('old/').parse({ target: 'archive/old' }),
    ).toEqual({ destination: 'archive/old/' })
    expect(
      folderRenameFormSchema('media/old/').parse({ target: 'new' }),
    ).toEqual({
      destination: 'media/new/',
    })
  })
})
