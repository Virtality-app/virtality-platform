// PROTOTYPE: throwaway. Out of practice, into the first real thing to do.
/* eslint-disable i18next/no-literal-string */
import Link from 'next/link'
import { Button } from '@virtality/ui/components/button'
import GuidePage from './guide-page'

const BIG = 'h-20 w-full max-w-md text-2xl md:text-2xl'

const GuideEnd = ({
  paired,
  onClose,
}: {
  /** They have a headset already. */
  paired: boolean
  onClose: () => void
}) => (
  <GuidePage
    said={[
      { text: 'That was a whole session. The next one is' },
      { text: 'yours.', mark: true },
    ]}
    note={
      paired
        ? undefined
        : 'Pair your headset once. After that it’s who, what, Start.'
    }
  >
    {paired ? (
      <Button autoFocus variant='primary' className={BIG} onClick={onClose}>
        Start a real one
      </Button>
    ) : (
      <>
        <Button asChild variant='primary' className={BIG}>
          <Link href='/prototype/headsets' onClick={onClose}>
            Pair your headset
          </Link>
        </Button>
        <Button
          variant='ghost'
          className='h-20 px-8 text-lg md:text-lg'
          onClick={onClose}
        >
          Later
        </Button>
      </>
    )}
  </GuidePage>
)

export default GuideEnd
