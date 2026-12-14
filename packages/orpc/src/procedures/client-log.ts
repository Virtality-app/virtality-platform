import { createAppLogger } from '@virtality/shared/observability'
import { z } from 'zod'
import { authed } from '../middleware/auth.ts'

/**
 * The console runs in the browser and can't reach the OTLP collector, so it
 * posts its log records here. They are written under `service.name=console`
 * and land in Loki as `{service_name="console"}`.
 */
const consoleLogger = createAppLogger({
  serviceName: 'console',
  defaultAttributes: {
    runtime: 'browser',
  },
})

// Records carry ids, counts, codes and short messages, never form text.
const MAX_ATTRIBUTES = 30

const AttributeValueSchema = z.union([
  z.string().max(2000),
  z.number(),
  z.boolean(),
  z.null(),
])

export const WriteClientLogSchema = z.object({
  level: z.enum(['info', 'warn', 'error']),
  /** `console.<subject>.<action>[.<outcome>]`, as in docs/logging-spec.md. */
  event: z
    .string()
    .max(120)
    .regex(/^console(\.[a-z0-9_]+){2,}$/),
  attributes: z
    .record(z.string().max(64), AttributeValueSchema)
    .refine((attributes) => Object.keys(attributes).length <= MAX_ATTRIBUTES)
    .default({}),
})

const writeClientLog = authed
  .route({ path: '/client-log/write', method: 'POST' })
  .input(WriteClientLogSchema)
  .handler(({ context, input }) => {
    consoleLogger[input.level](input.event, {
      ...input.attributes,
      // Set last so a record can't claim another user.
      userId: context.user.id,
    })
  })

export const clientLog = {
  write: writeClientLog,
}
