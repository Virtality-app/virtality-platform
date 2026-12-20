import { createAppLogger } from '@virtality/shared/observability'
import { z } from 'zod'
import { adminAuthed } from '../middleware/admin.ts'
import { authed } from '../middleware/auth.ts'

/**
 * The console and Adminboard run in the browser and can't reach the OTLP
 * collector, so they post their log records here. Each app's records are
 * written under its own `service.name` and land in Loki as
 * `{service_name="console"}` or `{service_name="adminboard"}`.
 */
const browserLogger = (serviceName: 'console' | 'adminboard') =>
  createAppLogger({
    serviceName,
    defaultAttributes: {
      runtime: 'browser',
    },
  })

const consoleLogger = browserLogger('console')
const adminboardLogger = browserLogger('adminboard')

// Records carry ids, counts, codes and short messages, never form text.
const MAX_ATTRIBUTES = 30

const AttributeValueSchema = z.union([
  z.string().max(2000),
  z.number(),
  z.boolean(),
  z.null(),
])

/** `<app>.<subject>.<action>[.<outcome>]`, as in docs/logging-spec.md. */
const clientLogSchemaFor = (app: 'console' | 'adminboard') =>
  z.object({
    level: z.enum(['info', 'warn', 'error']),
    event: z
      .string()
      .max(120)
      .regex(new RegExp(`^${app}(\\.[a-z0-9_]+){2,}$`)),
    attributes: z
      .record(z.string().max(64), AttributeValueSchema)
      .refine((attributes) => Object.keys(attributes).length <= MAX_ATTRIBUTES)
      .default({}),
  })

export const WriteClientLogSchema = clientLogSchemaFor('console')
export const WriteAdminboardClientLogSchema = clientLogSchemaFor('adminboard')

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

/** Adminboard's records. Admins only, like the rest of Adminboard. */
const writeAdminboardClientLog = adminAuthed
  .route({ path: '/client-log/write-adminboard', method: 'POST' })
  .input(WriteAdminboardClientLogSchema)
  .handler(({ context, input }) => {
    adminboardLogger[input.level](input.event, {
      ...input.attributes,
      // Set last so a record can't claim another user.
      userId: context.user.id,
    })
  })

export const clientLog = {
  write: writeClientLog,
  writeAdminboard: writeAdminboardClientLog,
}
