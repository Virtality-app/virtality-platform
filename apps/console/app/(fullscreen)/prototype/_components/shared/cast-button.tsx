// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { MonitorPlay, MonitorX } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'

const CastButton = ({
  casting,
  onCast,
}: {
  casting: boolean
  onCast: () => void
}) => (
  <Button
    variant='outline'
    className='h-14 px-6 text-base'
    data-tour='guide-cast'
    aria-pressed={casting}
    onClick={onCast}
  >
    {casting ? (
      <MonitorX className='size-5' />
    ) : (
      <MonitorPlay className='size-5' />
    )}
    {casting ? 'Stop casting' : 'Cast'}
  </Button>
)

export default CastButton
