import { createClientLog } from '@virtality/react-query/logging'

/**
 * Adminboard's structured logs, written under `service.name=adminboard`, so
 * they show up in Grafana as `{service_name="adminboard"}`. Name events
 * `adminboard.<subject>.<action>[.<outcome>]` (docs/logging-spec.md).
 */
export const clientLog = createClientLog('writeAdminboard')
