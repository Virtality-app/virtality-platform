import { describe, expect, it } from 'vitest'
import { translationEditFormSchema } from './translation-edit-form'

const schema = translationEditFormSchema('Hello {{name}}')
const issues = (english: string, greek: string) =>
  schema
    .safeParse({ english, greek })
    .error?.issues.map((issue) => [issue.path[0], issue.message])

describe('translationEditFormSchema', () => {
  it('accepts matching placeholders and blank Greek', () => {
    expect(issues('Hi {{name}}', 'Γεια {{name}}')).toBeUndefined()
    expect(issues('Hi {{name}}', '')).toBeUndefined()
  })

  it('names dropped placeholders on each side', () => {
    expect(issues('Hi', 'Γεια')).toEqual([['english', 'Missing {{name}}']])
    expect(issues('Hi {{name}}', 'Γεια')).toEqual([
      ['greek', 'Missing {{name}}'],
    ])
  })

  it('asks for English', () => {
    expect(issues(' ', '')).toEqual([['english', 'Enter the English text']])
  })
})
