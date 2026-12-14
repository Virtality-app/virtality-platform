import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  PatientSessionSchema,
  PatientSessionForm,
} from '@virtality/shared/types'
import {
  SessionCompletionSaveChoice,
  generateUUID,
} from '@virtality/shared/utils'
import {
  getQueryClient,
  useCompleteSession,
  useDeletePatientSession,
  useORPC,
  usePatientSession,
  useReusableProgram,
} from '@virtality/react-query'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'
import { clientLog, errorAttributes, errorCodeOf } from '@/lib/client-log'
import { notify } from '@/lib/notify'
import {
  buildInitialSessionCompletionDialogState,
  buildSessionCompletionPayload,
  canShowUpdateSourceProgramOption,
  type SessionCompletionDialogState,
} from '@/lib/session-completion-dialog'
import { buildSessionCompletionSummary } from '@/lib/session-completion-summary'

export type SessionCompletionValues = PatientSessionForm & {
  notes?: string | null
}

/** Data, form and save/discard actions behind the Session Completed dialog. */
export function useSessionCompletion() {
  const queryClient = getQueryClient()
  const orpc = useORPC()
  const { state, handler, patientId } = usePatientDashboard()
  const { isDialogOpen, completionSessionId, exercises } = state
  const { updatePatientDashboardState } = handler
  const { data: session } = usePatientSession({
    sessionId: completionSessionId ?? undefined,
  })
  const { data: sourceProgram } = useReusableProgram({
    id: session?.sourceReusableProgramId ?? undefined,
  })

  const [completionState, setCompletionState] =
    useState<SessionCompletionDialogState>(
      buildInitialSessionCompletionDialogState(null),
    )

  useEffect(() => {
    if (!isDialogOpen) return
    setCompletionState(
      buildInitialSessionCompletionDialogState(session?.sourceProgramName),
    )
  }, [isDialogOpen, session?.sourceProgramName])

  const showUpdateSourceProgram = canShowUpdateSourceProgramOption(
    {
      sourceReusableProgramId: session?.sourceReusableProgramId ?? null,
      sourceProgramName: session?.sourceProgramName ?? null,
    },
    sourceProgram,
  )

  const summary = useMemo(
    () => (isDialogOpen ? buildSessionCompletionSummary(session) : null),
    [isDialogOpen, session],
  )

  const refreshSessionLists = () => {
    queryClient.invalidateQueries({
      queryKey: orpc.patientSession.list.queryKey({
        input: { patientId },
      }),
    })
    queryClient.invalidateQueries({
      queryKey: orpc.reusableProgram.list.key(),
    })
  }

  const { mutateAsync: completeSession, isPending: isCompleting } =
    useCompleteSession({ onSuccess: refreshSessionLists })

  // Validation runs before the mutation is pending, so a quick second press
  // (or Esc) could otherwise start a second save.
  const submittingRef = useRef(false)

  const { mutate: deletePatientSession } = useDeletePatientSession({
    onSuccess: () => {
      trackAnalyticsEvent('session_deleted_without_save', {
        session_id: completionSessionId ?? '',
      })
    },
  })

  const form = useForm({
    resolver: zodResolver(
      PatientSessionSchema.extend({ notes: z.string().optional().nullable() }),
    ),
    defaultValues: {
      methods: [],
      otherEnabled: false,
      otherText: '',
      notes: '',
    },
    values: {
      notes: session?.notes ?? '',
    },
  })

  const closeDialog = () => {
    updatePatientDashboardState({
      isDialogOpen: false,
      completionSessionId: null,
    })
    form.reset()
  }

  const onSubmit = async (values: SessionCompletionValues) => {
    if (!completionSessionId) {
      // Nothing to save: close rather than leave a dialog no button can shut.
      clientLog.warn('console.session_completion.finish.no_session', {
        patientId,
      })
      closeDialog()
      return
    }
    if (submittingRef.current) return

    if (
      completionState.saveChoice ===
        SessionCompletionSaveChoice.UPDATE_SOURCE_PROGRAM &&
      !completionState.showUpdateConfirmation
    ) {
      setCompletionState((current) => ({
        ...current,
        showUpdateConfirmation: true,
      }))
      return
    }

    const therapies = {
      methods: values.methods ?? [],
      otherEnabled: values.otherEnabled ?? false,
      otherText: values.otherText,
    }
    const payload = buildSessionCompletionPayload({
      sessionId: completionSessionId,
      saveChoice: completionState.saveChoice,
      newProgramName: completionState.newProgramName,
      notes: values.notes,
      workingCopy: exercises,
      persistedRows:
        session?.sessionExercise?.map((exercise) => ({
          id: exercise.id,
          exerciseId: exercise.exerciseId,
        })) ?? [],
      createId: generateUUID,
    })
    const logAttributes = {
      patientSessionId: completionSessionId,
      patientId,
      saveChoice: completionState.saveChoice,
      exerciseCount: payload.exercises.length,
      therapyCount: therapies.methods.length,
      otherTherapy: therapies.otherEnabled,
    }

    submittingRef.current = true
    try {
      // The session, its therapies and any program change save together.
      await completeSession({ ...payload, supplementalTherapies: therapies })
    } catch (error) {
      if (errorCodeOf(error) === 'CONFLICT') {
        // An earlier press saved everything but its answer never arrived.
        clientLog.warn(
          'console.session_completion.finish.already_completed',
          logAttributes,
        )
        refreshSessionLists()
        closeDialog()
        return
      }
      clientLog.error('console.session_completion.finish.failed', {
        ...logAttributes,
        ...errorAttributes(error),
      })
      notify.error({
        key: 'sessionDialog.finishFailed',
        ns: 'patient-dashboard',
      })
      return
    } finally {
      submittingRef.current = false
    }

    trackAnalyticsEvent('supplemental_therapy_selected', {
      session_id: completionSessionId,
      therapy_count: therapies.methods.length,
      includes_other: therapies.otherEnabled,
    })
    trackAnalyticsEvent('session_notes_saved', {
      session_id: completionSessionId,
      notes_length: values.notes?.length ?? 0,
    })
    clientLog.info('console.session_completion.finish.completed', logAttributes)

    closeDialog()
  }

  const finish = form.handleSubmit(onSubmit, (errors) => {
    clientLog.warn('console.session_completion.finish.invalid', {
      patientSessionId: completionSessionId,
      fields: Object.keys(errors).join(','),
    })
  })

  const discard = () => {
    if (!completionSessionId) {
      clientLog.warn('console.session_completion.discard.no_session', {
        patientId,
      })
      closeDialog()
      return
    }
    clientLog.info('console.session_completion.discard.requested', {
      patientSessionId: completionSessionId,
      patientId,
    })
    const patientSessionId = completionSessionId
    closeDialog()
    deletePatientSession(
      { id: patientSessionId },
      {
        onError: (error) => {
          clientLog.error('console.session_completion.discard.failed', {
            patientSessionId,
            patientId,
            ...errorAttributes(error),
          })
        },
      },
    )
  }

  return {
    isDialogOpen,
    session,
    summary,
    form,
    completionState,
    setCompletionState,
    showUpdateSourceProgram,
    isCompleting,
    finish,
    discard,
  }
}

export type SessionCompletionForm = ReturnType<
  typeof useSessionCompletion
>['form']
