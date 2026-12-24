// PROTOTYPE: throwaway. Out of practice, into the first real thing to do.
/* eslint-disable i18next/no-literal-string */
import Link from 'next/link'
import { Button } from '@virtality/ui/components/button'
import GuideScene from './guide-scene'

const GuideEnd = ({
  paired,
  onClose,
}: {
  /** They have a headset already. */
  paired: boolean
  onClose: () => void
}) => (
  <GuideScene
    title='That was a whole session'
    actions={
      paired ? (
        <Button
          autoFocus
          variant='primary'
          className='h-16 px-12 text-xl md:text-xl'
          onClick={onClose}
        >
          Start a real one
        </Button>
      ) : (
        <>
          <Button
            asChild
            variant='primary'
            className='h-16 px-12 text-xl md:text-xl'
          >
            <Link href='/prototype/headsets' onClick={onClose}>
              Pair your headset
            </Link>
          </Button>
          <Button
            variant='ghost'
            className='h-16 px-6 text-base'
            onClick={onClose}
          >
            Later
          </Button>
        </>
      )
    }
  >
    Who, what, Start. It was practice, so nothing was saved.{' '}
    {paired
      ? 'The next one is for your own patient.'
      : 'Pair your own headset and the next one is real.'}
  </GuideScene>
)

export default GuideEnd
