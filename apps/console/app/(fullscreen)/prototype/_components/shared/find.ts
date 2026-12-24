// PROTOTYPE: throwaway. Search that ignores case and Greek accents.
export const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

/** True when every typed word starts a word in one of the texts. */
export const matches = (query: string, ...texts: string[]) => {
  const words = texts.flatMap((text) => plain(text).split(/[\s_]+/))
  return plain(query)
    .split(/\s+/)
    .every((part) => words.some((word) => word.startsWith(part)))
}
