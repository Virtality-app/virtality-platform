// PROTOTYPE: throwaway. What matters now keeps its ink, the rest steps back.
// Everything still works while faded. Whole class names, so Tailwind finds them.
const SENTENCE =
  '[&_[data-sentence]]:text-foreground/30 [&_[data-tour=guide-start]]:opacity-30'

const FOCUS: Record<string, string> = {
  'guide-who': `${SENTENCE} [&_[data-tour=guide-who][aria-expanded=false]]:text-foreground [&_[data-tour=guide-who][aria-expanded=false]]:no-underline`,
  'guide-what': `${SENTENCE} [&_[data-tour=guide-who]]:text-foreground [&_[data-tour=guide-what][aria-expanded=false]]:text-foreground [&_[data-tour=guide-what][aria-expanded=false]]:no-underline`,
  'guide-cast': '[&_button:not([data-tour=guide-cast])]:opacity-30',
  'guide-end': '[&_button:not([data-tour=guide-end])]:opacity-30',
}

export const focusOn = (target?: string) => (target ? FOCUS[target] : undefined)
