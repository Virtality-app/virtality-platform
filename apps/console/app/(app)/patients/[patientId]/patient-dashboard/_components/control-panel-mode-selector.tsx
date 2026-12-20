'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@virtality/ui/components/select'
import { PatientDashboardValue } from '@/context/patient-dashboard-context'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@virtality/ui/components/tooltip'
import {
  canEnterGameMode,
  canEnterImmersiveMode,
  isDashboardMode,
  isLeavingGameLocked,
  isLeavingImmersiveLocked,
  isProgramModeSwitchLocked,
} from '@/lib/control-panel-mode'
import { useClientT } from '@/i18n/use-client-t'
import { resolveGamesEnabled } from '@/lib/games-feature'
import type { GameSessionStatus } from '@/lib/game-session-state'
import type { ImmersivePlaybackStatus } from '@/lib/immersive-video-playback-reducer'

interface ModeSelectorProps {
  selectedMode: PatientDashboardValue['state']['selectedMode']
  setSelectedMode: PatientDashboardValue['handler']['setSelectedMode']
  programState: PatientDashboardValue['state']['programState']
  playbackStatus: ImmersivePlaybackStatus
  gameStatus?: GameSessionStatus
  frozen?: boolean
}

const ModeSelector = ({
  selectedMode,
  setSelectedMode,
  programState,
  playbackStatus,
  gameStatus = 'idle',
  frozen = false,
}: ModeSelectorProps) => {
  const { t } = useClientT('patient-dashboard')
  const programLocked = isProgramModeSwitchLocked(programState)
  const leavingLocked =
    selectedMode === 'immersive' && isLeavingImmersiveLocked(playbackStatus)
  const gameLocked = isLeavingGameLocked(gameStatus)
  const triggerDisabled = programLocked || leavingLocked || gameLocked || frozen

  const handleModeChange = (value: string) => {
    if (!isDashboardMode(value)) return
    if (value === 'immersive' && !canEnterImmersiveMode(programState)) return
    if (value === 'game' && !resolveGamesEnabled()) return
    if (value === 'game' && !canEnterGameMode(programState)) return
    if (leavingLocked && value !== 'immersive') return
    if (gameLocked) return
    setSelectedMode(value)
  }

  const trigger = (
    <SelectTrigger
      disabled={triggerDisabled}
      className='border dark:border-zinc-600 dark:bg-zinc-900'
    >
      <SelectValue placeholder={t('mode.placeholder')} />
    </SelectTrigger>
  )

  return (
    <TooltipProvider delayDuration={200}>
      <Select
        defaultValue='main'
        value={selectedMode}
        onValueChange={handleModeChange}
      >
        {leavingLocked ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className='inline-flex'>
                {trigger}
                <span className='sr-only'>{t('mode.leaveImmersiveHint')}</span>
              </span>
            </TooltipTrigger>
            <TooltipContent>{t('mode.leaveImmersiveHint')}</TooltipContent>
          </Tooltip>
        ) : (
          trigger
        )}
        <SelectContent className='dark:bg-zinc-900'>
          <SelectItem key='free' value='free'>
            {t('mode.free')}
          </SelectItem>
          <SelectItem key='main' value='main'>
            {t('mode.main')}
          </SelectItem>
          <SelectItem
            key='immersive'
            value='immersive'
            disabled={!canEnterImmersiveMode(programState)}
          >
            {t('mode.immersive')}
          </SelectItem>
          {(resolveGamesEnabled() || selectedMode === 'game') && (
            <SelectItem
              key='game'
              value='game'
              disabled={!canEnterGameMode(programState)}
            >
              {t('mode.game')}
            </SelectItem>
          )}
        </SelectContent>
      </Select>
    </TooltipProvider>
  )
}

export default ModeSelector
