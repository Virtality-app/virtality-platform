// PROTOTYPE: throwaway. Tap where it hurts.
import HumanBack from '@/components/body-map/human-back'
import HumanFront from '@/components/body-map/human-front'
import BodyMapPanel from '@/app/(app)/patients/_components/body-map-panel'
import { useClientT } from '@/i18n/use-client-t'
import type { BodyAreas } from '@/types/models'

const BodyEditor = ({
  value,
  onChange,
}: {
  value: BodyAreas
  onChange: (value: BodyAreas) => void
}) => {
  const { t } = useClientT('patients')
  return (
    <div className='grid grid-cols-2 gap-6'>
      <BodyMapPanel label={t('profile.front')}>
        <HumanFront
          value={value.front}
          onSelect={(front) => onChange({ ...value, front })}
        />
      </BodyMapPanel>
      <BodyMapPanel label={t('profile.back')}>
        <HumanBack
          value={value.back}
          onSelect={(back) => onChange({ ...value, back })}
        />
      </BodyMapPanel>
    </div>
  )
}

export default BodyEditor
