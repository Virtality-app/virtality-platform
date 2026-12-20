import { createClientLog } from '@virtality/react-query/logging'

export {
  errorAttributes,
  errorCodeOf,
  type ClientLogAttributes,
} from '@virtality/react-query/logging'

/**
 * The console's structured logs, written under `service.name=console`, so
 * they show up in Grafana as `{service_name="console"}`. Name events
 * `console.<subject>.<action>[.<outcome>]` (docs/logging-spec.md).
 */
export const clientLog = createClientLog('write')
