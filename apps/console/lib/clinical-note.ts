import { Delta } from 'quill'

/** The editor's text to store. Quill always ends its text with a newline. */
export const clinicalNoteText = (editorText: string): string =>
  editorText.replace(/\n$/, '')

const withoutLineBreaks = (text: string) => text.replace(/[\r\n]/g, '')

const deltaText = (delta: Delta) =>
  delta.ops
    .map((op) => (typeof op.insert === 'string' ? op.insert : ''))
    .join('')

/**
 * What the editor opens with. Older notes also have a stored rich-text copy
 * (`delta`) that edits never update. It is used only while it still says the
 * same as the text, where it brings back the line breaks the text lost.
 */
export const initialClinicalNote = (
  text: string,
  storedDelta: Delta | null,
): Delta | null => {
  const delta = storedDelta ? new Delta(storedDelta) : null
  if (
    delta &&
    !text.includes('\n') &&
    withoutLineBreaks(deltaText(delta)) === withoutLineBreaks(text)
  ) {
    return delta
  }
  return text ? new Delta().insert(text) : null
}
