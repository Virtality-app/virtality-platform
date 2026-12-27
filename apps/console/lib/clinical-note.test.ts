// @vitest-environment jsdom
import { Delta } from 'quill'
import { describe, expect, it } from 'vitest'
import { clinicalNoteText, initialClinicalNote } from './clinical-note'

const textOf = (delta: Delta | null) =>
  delta?.ops.map((op) => op.insert).join('')

describe('clinicalNoteText', () => {
  it('keeps line breaks and blank lines, without the editor’s last newline', () => {
    expect(clinicalNoteText('pain left knee\n\nno surgery\n')).toBe(
      'pain left knee\n\nno surgery',
    )
  })

  it('is empty for an empty editor', () => {
    expect(clinicalNoteText('\n')).toBe('')
  })
})

describe('initialClinicalNote', () => {
  const stored = new Delta().insert('pain left knee\nno surgery\n')

  it('opens the saved text with its line breaks', () => {
    expect(textOf(initialClinicalNote('one\ntwo', null))).toBe('one\ntwo')
    expect(initialClinicalNote('', null)).toBeNull()
  })

  it('brings back lost line breaks from a rich-text copy that still matches', () => {
    expect(
      textOf(initialClinicalNote('pain left kneeno surgery', stored)),
    ).toBe('pain left knee\nno surgery\n')
  })

  it('prefers the text once it was edited after the rich-text copy', () => {
    expect(textOf(initialClinicalNote('knee is better', stored))).toBe(
      'knee is better',
    )
    expect(
      textOf(initialClinicalNote('pain left kneeno\nsurgery', stored)),
    ).toBe('pain left kneeno\nsurgery')
  })
})
