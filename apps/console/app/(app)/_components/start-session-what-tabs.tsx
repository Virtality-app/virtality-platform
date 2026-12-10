'use client'

import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import type { HomePickerTab } from '@/lib/home-session-picker'

/** The Programs | Games switch at the top of the "What" step. */
const StartSessionWhatTabs = ({
  tab,
  onChange,
}: {
  tab: HomePickerTab
  onChange: (tab: HomePickerTab) => void
}) => {
  const { t } = useClientT('home')
  const tabs: { key: HomePickerTab; label: string }[] = [
    { key: 'program', label: t('startSession.programs') },
    { key: 'game', label: t('startSession.games') },
  ]

  return (
    <div
      role='tablist'
      aria-label={t('startSession.what')}
      className='bg-muted grid grid-cols-2 gap-1 rounded-lg p-1'
    >
      {tabs.map(({ key, label }) => (
        <button
          key={key}
          type='button'
          role='tab'
          aria-selected={tab === key}
          onClick={() => onChange(key)}
          className={cn(
            'focus-visible:ring-ring/50 rounded-md px-2 py-1 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px]',
            tab === key
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export default StartSessionWhatTabs
