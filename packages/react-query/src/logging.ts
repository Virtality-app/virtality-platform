/**
 * Browser logging, on its own entry point so a test that mocks
 * `@virtality/react-query` doesn't also hide the logger.
 */
export {
  createClientLog,
  errorAttributes,
  errorCodeOf,
  errorStatusOf,
} from './client-log.js'
export type {
  ClientLog,
  ClientLogAttributes,
  ClientLogLevel,
  ClientLogProcedure,
} from './client-log.js'
export { watchUncaughtErrors } from './uncaught-errors.js'
