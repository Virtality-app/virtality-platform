import { createAppLogger } from '@virtality/shared/observability'

const logger = createAppLogger({ serviceName: 'server' })

export const authLogger = logger.child({ component: 'auth' })
export const billingLogger = logger.child({ component: 'billing' })
