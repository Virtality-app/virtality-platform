// PROTOTYPE: throwaway. The pen under the word that matters in a greeting.
import { underline } from './hand'
import Pen from './pen'
import { useBox } from './use-box'

const GuideStroke = () => {
  const box = useBox('guide-mark')
  if (!box) return null
  const word = { ...box, left: box.left + 8, width: box.width - 16 }
  return (
    <svg
      aria-hidden
      className='pointer-events-none fixed inset-0 z-40 size-full'
    >
      <Pen d={underline(word)} after={0.6} takes={0.5} />
    </svg>
  )
}

export default GuideStroke
