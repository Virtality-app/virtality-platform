export type ProvisionedDeviceConfirmAction = 'unpair' | 'detach' | 'remove'

type ConfirmCopy = {
  title: string
  description: string
  confirmLabel: string
  success: string
  failure: string
  irreversible: boolean
}

/** What each headset action changes, for its confirmation and toasts. */
export function provisionedDeviceConfirmCopy(
  action: ProvisionedDeviceConfirmAction,
  accessCode: string | null,
): ConfirmCopy {
  switch (action) {
    case 'unpair':
      return {
        title: 'Unpair headset',
        description:
          'Signs the headset out. It has to be paired again before anyone can use it.',
        confirmLabel: 'Unpair',
        success: 'Headset unpaired',
        failure: 'Failed to unpair',
        irreversible: false,
      }
    case 'detach':
      return {
        title: 'Detach to inventory',
        description: accessCode
          ? `Takes the headset off ${accessCode} and back to inventory. Whoever redeems ${accessCode} won't get it.`
          : 'Takes the headset off its Access Code and back to inventory.',
        confirmLabel: 'Detach',
        success: 'Moved to inventory',
        failure: 'Failed to detach',
        irreversible: false,
      }
    case 'remove':
      return {
        title: 'Remove headset',
        description:
          'Deletes the headset record. To use the headset again, pair it as a new device.',
        confirmLabel: 'Remove headset',
        success: 'Device removed',
        failure: 'Failed to remove',
        irreversible: true,
      }
  }
}
