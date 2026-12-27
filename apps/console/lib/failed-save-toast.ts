import type { QueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'

/** Shared id, so several saves failing together show one toast. */
export const FAILED_SAVE_TOAST_ID = 'save-failed'

/**
 * Saves that need no toast from here: each one shows its own message, or
 * runs in the background and is repaired without the user. Everything not
 * listed toasts, so a new save can't fail silently.
 */
const HANDLED_ELSEWHERE = new Set([
  // Own message next to the field, card or dialog.
  'consoleAccessCode.redeem',
  'consoleBilling.scheduleCyclePlanChange',
  'consoleBilling.startSubscribeCheckout',
  'consolePromo.cancelPending',
  'consolePromo.redeem',
  'consolePromo.remove',
  'consolePromo.savePending',
  'devicePairing.cancel',
  'devicePairing.start',
  'patientSession.complete',
  'pendingAccountDeletion.approve',
  'pendingAccountDeletion.cancel',
  'pendingAccountDeletion.inspect',
  'pendingAccountDeletion.resend',
  'pendingAccountDeletion.start',
  'pendingPasswordChange.approve',
  'pendingPasswordChange.cancel',
  'pendingPasswordChange.inspect',
  'pendingPasswordChange.resend',
  'pendingPasswordChange.startChange',
  'pendingPasswordChange.startSetup',
  'user.updateInfo',
  // Background. The next headset report or session change sends it again.
  'deviceVideo.applyEvent',
  'deviceVideo.remove',
  'deviceVideo.reportLibraryState',
  'deviceVideo.requestDownload',
  'patientSession.syncWorkingCopy',
  // Background. Nothing the user entered is lost.
  'entitlementClock.markTrialWelcomeSeen',
  'renewPrompt.evaluate',
])

const errorCode = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error
    ? error.code
    : undefined

/** oRPC keys a mutation as `[path, { type }]`. */
const procedurePath = (mutationKey: readonly unknown[] | undefined) =>
  Array.isArray(mutationKey?.[0]) ? mutationKey[0].join('.') : ''

export const needsFailedSaveToast = (
  mutationKey: readonly unknown[] | undefined,
  error: unknown,
): boolean => {
  const path = procedurePath(mutationKey)
  // The paid gate has its own dialog.
  if (path === 'patientSession.startGame' && errorCode(error) === 'FORBIDDEN') {
    return false
  }
  return !HANDLED_ELSEWHERE.has(path)
}

/** Toasts every save that fails for good (after any retries). */
export const watchFailedSaves = (queryClient: QueryClient) =>
  queryClient.getMutationCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'error') return
    const { error } = event.action
    if (!needsFailedSaveToast(event.mutation.options.mutationKey, error)) return
    notify.error({ key: 'toast.saveFailed' }, { toastId: FAILED_SAVE_TOAST_ID })
  })
