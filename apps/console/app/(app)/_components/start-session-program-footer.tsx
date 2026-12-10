'use client'

import Link from 'next/link'
import { Plus, Zap } from 'lucide-react'
import { useClientT } from '@/i18n/use-client-t'
import { QUICK_START_PROGRAM_ID } from '@/lib/home-session-picker'
import { withReturnTo } from '@/lib/home-picker-return'
import StartSessionOption from './start-session-option'
import type { StartSessionPicker } from './use-start-session-picker'

/** Quick Start and New program, pinned under the Programs list. */
const StartSessionProgramFooter = ({
  picker,
}: {
  picker: StartSessionPicker
}) => {
  const { t } = useClientT('home')
  const { selection, selectProgram, returnTo } = picker

  return (
    <>
      <StartSessionOption
        selected={selection.programId === QUICK_START_PROGRAM_ID}
        onSelect={() => selectProgram(QUICK_START_PROGRAM_ID)}
      >
        <div className='min-w-0 flex-1'>
          <div>{t('startSession.quickStart')}</div>
          <small className='text-muted-foreground block text-xs'>
            {t('startSession.quickStartHint')}
          </small>
        </div>
        <Zap className='text-muted-foreground size-4' />
      </StartSessionOption>
      <Link
        href={withReturnTo('/programs/new', returnTo)}
        className='text-muted-foreground hover:text-foreground flex items-center gap-2 text-[13px]'
      >
        <Plus className='size-4' /> {t('startSession.newProgram')}
      </Link>
    </>
  )
}

export default StartSessionProgramFooter
