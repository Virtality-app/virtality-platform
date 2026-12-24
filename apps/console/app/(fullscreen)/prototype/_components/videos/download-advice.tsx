// PROTOTYPE: throwaway. Said once on the page instead of in a dialog before
// every download.
/* eslint-disable i18next/no-literal-string */
import { SleepModePath } from '@/app/(app)/vr-video/_components/sleep-mode-path'

const DownloadAdvice = () => (
  <div className='-mt-4 max-w-[65ch]'>
    <p>
      Downloads stop when the headset falls asleep. Keep it charging, and set
      its sleep mode to 4 hours:
    </p>
    <SleepModePath />
  </div>
)

export default DownloadAdvice
