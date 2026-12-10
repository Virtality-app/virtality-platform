'use client'

import { useClientT } from '@/i18n/use-client-t'

/** A Game Session with no Game Runs: kept in history, not an error. */
const GameSessionRunsEmpty = () => {
  const { t } = useClientT('patients')
  return (
    <div className='bg-muted/40 rounded-lg border border-dashed p-6 text-sm'>
      <p className='font-medium'>{t('session.game.emptyTitle')}</p>
      <p className='text-muted-foreground mt-1'>
        {t('session.game.emptyBody')}
      </p>
    </div>
  )
}

export default GameSessionRunsEmpty
