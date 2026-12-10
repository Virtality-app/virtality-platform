'use client'
import { useState, MouseEvent } from 'react'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@virtality/ui/components/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Button } from '@virtality/ui/components/button'
import { Check, ChevronsUpDown, Dumbbell, Loader2, X } from 'lucide-react'
import { useClientT } from '@/i18n/use-client-t'
import { SelectionOptions } from './program-selection-options'
import { cn } from '@/lib/utils'
import {
  LAST_ACTIVITY_KIND,
  toLastActivityCells,
} from '@virtality/shared/types'
import { usePatient, useReusablePrograms } from '@virtality/react-query'
import {
  buildProgramSelectionState,
  orderProgramsForDashboardSelection,
} from '@/lib/patient-dashboard-program-selection'

const ProgramSelector = ({ className }: { className?: string }) => {
  const { t } = useClientT('patient-dashboard')
  const { state, handler, store, patientLocalData, patientId } =
    usePatientDashboard()

  const { data: patient } = usePatient({ patientId })
  const { data: programs, isLoading: programsLoading } = useReusablePrograms()
  const { selectedProgram, inQuickStart, activeExerciseData } = state
  const { updatePatientDashboardState, setInQuickStart } = handler

  const [isComboBoxOpen, setIsComboBoxOpen] = useState(false)

  const orderedPrograms = orderProgramsForDashboardSelection(
    programs ?? [],
    patientLocalData.lastProgram,
  )

  const programSelect = (programId: string) => {
    const pickedProgram =
      programs?.find((program) => program.id === programId) ?? null

    if (!pickedProgram || !patient) return

    store?.setRow('patients', patient.id, {
      ...patientLocalData,
      lastProgram: pickedProgram.id,
      ...toLastActivityCells({
        kind: LAST_ACTIVITY_KIND.Program,
        id: pickedProgram.id,
      }),
    })

    updatePatientDashboardState(
      buildProgramSelectionState(pickedProgram, activeExerciseData),
    )

    setIsComboBoxOpen(!isComboBoxOpen)
  }

  const programSelectionClear = (e: MouseEvent) => {
    if (!patient) return
    e.stopPropagation()
    updatePatientDashboardState({
      selectedProgram: null,
      exercises: [],
      activeExerciseData: {
        id: null,
        currentRep: 0,
        currentSet: 0,
        totalReps: 0,
        totalSets: 0,
      },
    })
    store?.delCell('patients', patient.id, 'lastProgram')
  }

  const quickStartHandler = () => {
    if (!patient) return
    updatePatientDashboardState({
      selectedProgram: null,
      exercises: [],
      activeExerciseData: {
        id: null,
        currentRep: 0,
        currentSet: 0,
        totalReps: 0,
        totalSets: 0,
      },
    })
    store?.delCell('patients', patient.id, 'lastProgram')
    setInQuickStart(!inQuickStart)
  }

  return (
    <Popover open={isComboBoxOpen} onOpenChange={setIsComboBoxOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          className={cn(
            'hover:bg-card justify-start text-zinc-900 dark:border-zinc-600 dark:text-zinc-200',
            className,
          )}
        >
          {programsLoading ? (
            <Loader2 className='animate-spin' />
          ) : (
            <>
              <Dumbbell />
              <span className='min-w-0 flex-1 truncate text-left'>
                {selectedProgram ? (
                  selectedProgram.name
                ) : (
                  <SelectionOptions quickStartHandler={quickStartHandler} />
                )}
              </span>
              <div className='flex shrink-0 items-center gap-2'>
                {selectedProgram && (
                  <div
                    role='button'
                    className='hover:bg-accent rounded p-0.5'
                    onClick={programSelectionClear}
                  >
                    <X />
                  </div>
                )}

                <ChevronsUpDown className='opacity-50' />
              </div>
            </>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className='p-0 dark:border-zinc-600'>
        <Command>
          <CommandInput
            placeholder={t('programSelector.search')}
            className='h-9'
          />
          <CommandList>
            <CommandEmpty>{t('programSelector.empty')}</CommandEmpty>
            <CommandGroup>
              <CommandItem>
                <SelectionOptions
                  quickStartHandler={quickStartHandler}
                  onlyQuickStart
                />
              </CommandItem>
              {orderedPrograms.map((program) => (
                <CommandItem
                  key={program.id}
                  value={program.name + ' - ' + program.id}
                  onSelect={() => programSelect(program.id)}
                >
                  {program.name}
                  <Check
                    className={cn(
                      'ml-auto',
                      selectedProgram?.id === program.id
                        ? 'opacity-100'
                        : 'opacity-0',
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default ProgramSelector
