const WARNING_BADGE_CLASS =
  'border-warning-border bg-warning-soft text-warning-foreground'

const SUCCESS_BADGE_CLASS =
  'border-success-border bg-success-soft text-success-foreground'

export type AdminEmailWorkflowBadgeInput = {
  kind: 'send-readiness'
  ready: boolean
}

export type AdminEmailWorkflowBadgeConfig = {
  label: string
  variant: 'outline'
  className: string
  /** Keeps badge width stable when status text changes between drafts. */
  minWidthClass: string
}

function createWorkflowBadgeConfig(
  label: string,
  isPositive: boolean,
  minWidthClass: string,
): AdminEmailWorkflowBadgeConfig {
  return {
    label,
    variant: 'outline',
    className: isPositive ? SUCCESS_BADGE_CLASS : WARNING_BADGE_CLASS,
    minWidthClass,
  }
}

export function getAdminEmailWorkflowBadgeConfig(
  input: AdminEmailWorkflowBadgeInput,
): AdminEmailWorkflowBadgeConfig {
  switch (input.kind) {
    case 'send-readiness':
      return createWorkflowBadgeConfig(
        input.ready ? 'Send-ready' : 'Not send-ready',
        input.ready,
        'min-w-[6.75rem]',
      )
  }
}
