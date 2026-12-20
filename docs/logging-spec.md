# Logging Specification (Grafana/Loki/OTel)

## Purpose

This document defines the log contract for Virtality services and Unity clients so all logs can be queried consistently in Grafana and Loki through OpenTelemetry.

Goals:

- Keep one log shape across backend services and Unity runtimes.
- Preserve machine-readable fields for filtering, alerting, and dashboards.
- Keep event naming predictable so cross-service investigations are easy.

## Observability Path

The expected ingestion path is:

1. Application emits structured logs (JSON-compatible fields).
2. OpenTelemetry SDK/exporter sends logs via OTLP.
3. OpenTelemetry Collector receives and forwards logs to Loki.
4. Grafana queries Loki with LogQL.

Local defaults already used in this repository:

- OTLP HTTP endpoint: `http://localhost:4318/v1/logs`
- OTLP base endpoint: `http://localhost:4318`
- Loki endpoint: `http://localhost:3100`
- Grafana endpoint: `http://localhost:3005`

## Canonical Log Record Schema

Every emitted log record MUST include these fields.

| Field                         | Type                  | Required | Description                                                                                                 |
| ----------------------------- | --------------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `ts`                          | string (ISO-8601 UTC) | yes      | Event timestamp, for example `2026-04-25T18:58:00.000Z`.                                                    |
| `level`                       | enum                  | yes      | One of `debug`, `info`, `warn`, `error`.                                                                    |
| `event`                       | string                | yes      | Stable event identifier (see naming rules).                                                                 |
| `message`                     | string                | yes      | Human-readable short message; defaults to `event` if not provided.                                          |
| `service.name`                | string                | yes      | Logical producer name (for example `server`, `socket`, `adminboard`, `website`, `console`, `unity-client`). |
| `service.namespace`           | string                | yes      | Namespace, default `virtality`.                                                                             |
| `service.version`             | string                | yes      | What is running: the deployed commit SHA for our services, the app version for Unity.                       |
| `deployment.environment.name` | string                | yes      | Environment label, for example `development`, `preview`, `production`.                                      |

Additional fields are strongly recommended when relevant:

- `component`: subsystem in a service, for example `http`, `device-event-controller`, `networking`.
- `runtime`: runtime type, for example `hono`, `socket.io`, `nextjs-server`, `unity`.
- Correlation fields: `requestId`, `sessionId`, `roomCode`, `userId`, `deviceId`, `traceId`, `spanId`.

## Field Naming Rules

- Use `camelCase` for custom attributes (`durationMs`, `statusCode`, `activeRoomCount`).
- Use OpenTelemetry semantic resource keys with dots (`service.name`, `deployment.environment.name`).
- Keep keys stable; never rename keys without a migration plan.
- Prefer primitive values (`string`, `number`, `boolean`) or arrays of primitives.
- For complex objects, flatten key fields when possible instead of embedding large nested objects.

## Event Naming Convention

Event names MUST follow:

`<domain>.<subject>.<action>[.<outcome>]`

Examples already in this codebase:

- `http.request.completed`
- `http.request.failed`
- `service.start`
- `service.shutdown`
- `socket.connection.open`
- `socket.room.joined`
- `adminboard.patients.list.unauthorized`
- `website.contact_submit.requested`

Rules:

- Event names are lowercase and dot-separated.
- Event names are immutable IDs; do not include dynamic values in the name.
- Dynamic context belongs in attributes (`roomCode`, `statusCode`, `errorCode`).
- Use explicit outcome suffixes for critical paths: `completed`, `failed`, `rejected`, `unauthorized`.

## Severity Level Guidance

- `debug`: high-volume diagnostic detail for development/troubleshooting.
- `info`: expected lifecycle and business flow milestones.
- `warn`: unexpected but handled states (validation issues, forbidden access, retries).
- `error`: operation failed or system health is degraded.

Do not use `error` for expected control flow. A call from a signed-out user (401) is `info`.

## Error Logging Contract

For all failure paths:

- Use `level=error`.
- Keep `event` action-specific (for example `unity.telemetry.export.failed`).
- Pass whatever was thrown as `error`. Don't pick it apart at the call site:

```ts
logger.error('billing.subscription.sync.failed', { subscriptionId, error })
```

The shared logger replaces `error` with these fields, so Loki can filter and group on each one:

| Field          | Content                                                                             |
| -------------- | ----------------------------------------------------------------------------------- |
| `errorName`    | Class name, for example `PrismaClientKnownRequestError`.                            |
| `errorMessage` | The message.                                                                        |
| `errorCode`    | The error's `code`, or the first one found in its causes (`P2002`, `ECONNREFUSED`). |
| `errorStack`   | The stack, if there is one.                                                         |
| `errorCause`   | Up to three causes, nearest first, joined with `<`.                                 |

Producers that don't use the shared logger, such as Unity, emit the same fields themselves.

Text longer than 8,000 characters is cut. A value that can't be logged is reported with `console.error` and never throws.

### Don't swallow errors

- A `catch` either rethrows or logs. `catch(() => undefined)` hides the only evidence.
- In an oRPC procedure, map the errors you expect and pass the rest to `toUnexpectedError()` (`packages/orpc/src/unexpected-error.ts`). It answers 500 for anything but a plain `new Error('…')`, so a database failure is not logged as the caller's mistake.

### Failures logged for you

| Event                               | Logged when                                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `orpc.procedure.failed`             | An API procedure fails. `error` from 500 up, `info` for 401, otherwise `warn`.                             |
| `http.request.completed`            | Every request. `error` from 500 up, with the error if the route threw.                                     |
| `auth.request.failed`               | Better Auth hits an unexpected error. Refusals are `auth.request.reported` and `auth.sign_in.refused`.     |
| `billing.stripe_webhook.failed`     | A Stripe event could not be processed. The plugin still answers 200, so Stripe does not send it again.     |
| `billing.access_code.redeem.failed` | A sign-up or sign-in went through, but its Access Code did not.                                            |
| `email.send.failed`                 | The mail server refused an email. `email.send.completed` has its answer. Recipients are never logged.      |
| `service.crashed`                   | Nothing caught an error in the API, socket or team bot. The process sends the log, then exits with code 1. |
| `<app>.request.failed`              | A page, route handler or server action of a Next.js app threw (`instrumentation.ts`).                      |

## Correlation and Traceability

To support cross-system debugging, propagate and log correlation IDs:

- HTTP/API: `requestId` (propagated via `x-request-id` where available).
- Multiplayer/session flows: `roomCode`, `sessionId`, `socketId` (backend) and Unity equivalents.
- User/device context: `userId`, `deviceId` when safe to log.
- Traces: `trace_id`, `span_id`, set by the log exporter on every line of a traced request.

On the server these are automatic. `createRequestLog` starts a log context with the `requestId`, `authMiddleware` adds the `userId`, and every line logged while handling that request carries both, from any package. Don't pass them by hand. For work that doesn't start from a request, open a context yourself:

```ts
import {
  extendLogContext,
  runWithLogContext,
} from '@virtality/shared/observability'

await runWithLogContext({ jobRunId }, async () => {
  // every line logged in here has jobRunId
  extendLogContext({ subscriptionId }) // and from here on, subscriptionId too
})
```

The API returns the id in the `x-request-id` response header, so a failed call in the browser's network tab leads straight to its log lines: `{service_name="server"} | requestId="…"`.

At least one correlation identifier SHOULD be present for every log outside startup/shutdown events.

### Traces

The API records one trace per request (`services/server/src/lib/tracing.ts`). It shows how long each step took: database queries, `fetch`, Node HTTP (Stripe and S3) and email. In Grafana, open a log line and click **Trace**. Tempo keeps traces for 7 days.

To time another slow step, wrap it:

```ts
import { withSpan } from '@virtality/shared/observability'

await withSpan('pdf.render', { pageCount }, () => render(report))
```

- Attributes follow the same privacy rules as logs. Never put an email address, a token or a patient's data in one.
- Query strings and error messages are left out on purpose. The log line has the error.
- The socket, the Next.js apps and the headset don't record traces. Follow a browser call by its `x-request-id`.
- `OTEL_TRACES_ENABLED=false` turns traces off.

## Unity Producer Requirements

Unity logging implementation SHOULD:

1. Emit records that conform to the canonical schema.
2. Set resource attributes:
   - `service.name=unity-client` (or another agreed stable name)
   - `service.namespace=virtality`
   - `service.version=<unity build/app version>`
   - `deployment.environment.name=<environment>`
3. Export via OTLP HTTP to `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` when configured.
4. Buffer and batch logs to avoid per-event network calls.
5. Fail open: if OTLP export is unavailable, application flow must continue.
6. Redact or exclude sensitive data before emission.

Recommended Unity default attributes:

- `runtime=unity`
- `platform` (for example `windows`, `macos`, `android`, `quest`)
- `buildType` (for example `debug`, `release`)
- `appMode` (for example `vr`, `simulator`)

## Console Producer

The console runs in the browser, which can't reach the OTLP collector. It logs through `clientLog` (`apps/console/lib/client-log.ts`, built on `createClientLog` from `@virtality/react-query/logging`), which posts each record to the signed-in `clientLog.write` procedure. The server writes it under `service.name=console`, `runtime=browser`, adds the caller's `userId`, and Loki shows it as `{service_name="console"}`.

- Event names must match `console.<subject>.<action>[.<outcome>]`; the server refuses others.
- Attributes are flat strings, numbers, booleans or null: at most 30, with strings cut to 2000 characters.
- Logging never throws or blocks the UI. A record sent before the oRPC client is set up is dropped.
- Failures carry `errorCode` (the oRPC code), `errorStatus` (its HTTP status), `errorName`, `errorMessage` and `errorStack` (`errorAttributes()`).
- Never log form text such as session notes or free-text therapies. Log ids, counts and flags instead.
- Uncaught errors and unhandled rejections are logged as `console.browser.uncaught_error` (error), with `kind`, `path` and, for errors, `source`, `line` and `column`. Each distinct message is sent once, at most 20 per page load. Signed-out pages, such as sign-up, can't write logs.

Session end and completion events, for tracing a session that didn't finish:

| Event                                                      | Level        | Where                                                                    |
| ---------------------------------------------------------- | ------------ | ------------------------------------------------------------------------ |
| `console.session_end.received`                             | info         | End or EndAck arrived for the running session                            |
| `console.session_end.no_session`                           | warn         | End or EndAck arrived with no session: no dialog opens                   |
| `console.session_end.progress_save.failed`                 | error        | Saving the last exercise's progress failed; the dialog still opens       |
| `console.session_end.interrupted`                          | warn         | The headset dropped mid-session and the session was saved as interrupted |
| `console.session_end.interrupt_save.failed`                | error        | Saving that interrupted session failed                                   |
| `console.session_completion.finish.completed`              | info         | Finish saved the session                                                 |
| `console.session_completion.finish.failed`                 | error        | Finish failed; the clinician saw an error and can retry                  |
| `console.session_completion.finish.already_completed`      | warn         | A retry found the session already saved; the dialog closed               |
| `console.session_completion.finish.invalid`                | warn         | The form didn't validate (`fields` names which)                          |
| `console.session_completion.finish.no_session`             | warn         | Finish with no session id; the dialog closed                             |
| `console.session_completion.discard.requested` / `.failed` | info / error | Discard session record, and its delete failing                           |

Games and the room scan:

| Event                               | Level | Where                                                                                          |
| ----------------------------------- | ----- | ---------------------------------------------------------------------------------------------- |
| `console.game.load.refused`         | warn  | The headset refused a load: `reason`, the room `problem` (or null) and the console status      |
| `console.game.load_failed.unparsed` | warn  | An `onGameLoadFailed` this console can't parse, with the `payload` as sent                     |
| `console.room_scan.status.unparsed` | warn  | A `spaceStatus` this console can't parse, with the `payload`: the card stays on its old answer |

On the server, `patientSession.complete` logs `patient_session.completed`, `patient_session.completion.already_completed` (warn) and `patient_session.completion.failed` (warn for a refused request, error for a broken save), all keyed by `patientSessionId`.

## Adminboard Producer

Adminboard logs the same way, through `apps/adminboard/lib/client-log.ts` and the admin-only `clientLog.writeAdminboard` procedure. The server writes under `service.name=adminboard`, `runtime=browser`, with the caller's `userId`, so Loki shows it as `{service_name="adminboard"}`. Event names must match `adminboard.<subject>.<action>[.<outcome>]`, and the other rules above apply.

| Event                               | Level       | Where                                                                                                               |
| ----------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `adminboard.action.failed`          | error       | A failure toast (`notify.error`) for a 5xx or a request that never got an answer: `toastTitle` is the toast's title |
| `adminboard.action.rejected`        | warn / info | A failure toast for a refused request (4xx; 401 is info), or for a check in the browser that passes no error        |
| `adminboard.page.render.failed`     | error       | A page threw while rendering: `boundary` is `route` (`app/error.tsx`) or `root` (`app/global-error.tsx`), `digest`  |
| `adminboard.browser.uncaught_error` | error       | An uncaught error or unhandled rejection, as for the console                                                        |

## Data Safety and Privacy

Never log:

- Access tokens, refresh tokens, API keys, passwords.
- Full PII payloads unless explicitly approved.
- Large binary payloads.

- Request inputs or relayed socket payloads. Log field names (`describeFields()`) or a size instead.

When user context is required, prefer stable IDs over personal details.

As a safety net, the shared logger replaces the value of any attribute whose name contains `password`, `secret`, `token`, `credential`, `authorization`, `cookie` or `apiKey` with `[redacted]`, also inside nested objects and JSON text. The list is in `packages/shared/src/observability/redact.ts`. It only sees names: a secret inside a plain message or an error text is not caught.

## Example Log Records

Backend-style success event:

```json
{
  "ts": "2026-04-25T18:58:00.000Z",
  "level": "info",
  "event": "http.request.completed",
  "message": "http.request.completed",
  "service.name": "server",
  "service.namespace": "virtality",
  "service.version": "1.2.3",
  "deployment.environment.name": "preview",
  "component": "http",
  "requestId": "615a8ca2-2d0a-4bcf-bd5f-b0284ce13ec5",
  "method": "GET",
  "path": "/api/v1/devices/abc",
  "statusCode": 200,
  "durationMs": 41
}
```

Unity-style failure event:

```json
{
  "ts": "2026-04-25T18:58:03.102Z",
  "level": "error",
  "event": "unity.telemetry.export.failed",
  "message": "OTLP export request failed",
  "service.name": "unity-client",
  "service.namespace": "virtality",
  "service.version": "0.19.0",
  "deployment.environment.name": "development",
  "runtime": "unity",
  "platform": "quest",
  "sessionId": "session-7f2d",
  "errorName": "HttpRequestException",
  "errorMessage": "Connection refused",
  "retryCount": 3
}
```

## Appendix: Unity C# Pseudocode

This is intentionally pseudocode (not drop-in production code) to show the expected mapping and exporter flow.

```csharp
using OpenTelemetry;
using OpenTelemetry.Logs;
using OpenTelemetry.Resources;

public static class UnityObservability
{
    private static ILogger _logger;
    private static readonly Dictionary<string, object> _defaultAttrs = new()
    {
        ["runtime"] = "unity",
        ["platform"] = UnityEngine.Application.platform.ToString().ToLowerInvariant(),
        ["buildType"] = UnityEngine.Debug.isDebugBuild ? "debug" : "release",
        ["appMode"] = "vr"
    };

    public static void Init(string environment, string serviceVersion)
    {
        // Prefer explicit logs endpoint; fallback to OTLP base endpoint.
        var logsEndpoint = Env("OTEL_EXPORTER_OTLP_LOGS_ENDPOINT", "http://localhost:4318/v1/logs");
        var serviceName = Env("OTEL_SERVICE_NAME", "unity-client");
        var serviceNamespace = Env("OTEL_SERVICE_NAMESPACE", "virtality");

        var loggerFactory = LoggerFactory.Create(builder =>
        {
            builder.AddOpenTelemetry(options =>
            {
                options
                    .SetResourceBuilder(ResourceBuilder.CreateDefault().AddAttributes(new Dictionary<string, object>
                    {
                        ["service.name"] = serviceName,
                        ["service.namespace"] = serviceNamespace,
                        ["service.version"] = serviceVersion,
                        ["deployment.environment.name"] = environment
                    }))
                    .AddOtlpExporter(otlp =>
                    {
                        otlp.Endpoint = new Uri(logsEndpoint);
                        otlp.Protocol = OtlpExportProtocol.HttpProtobuf;
                    });
            });
        });

        _logger = loggerFactory.CreateLogger("unity");
    }

    public static void Log(
        string level,
        string @event,
        Dictionary<string, object> attrs,
        string message = null)
    {
        var all = Merge(_defaultAttrs, attrs);

        // Contract-level fields expected in Loki/Grafana queries.
        all["ts"] = DateTime.UtcNow.ToString("O");
        all["level"] = level;                 // debug|info|warn|error
        all["event"] = @event;                // <domain>.<subject>.<action>[.<outcome>]
        all["message"] = message ?? @event;

        // Example correlation keys when available:
        // requestId, sessionId, roomCode, userId, deviceId, traceId, spanId

        switch (level)
        {
            case "debug": _logger.LogDebug("{@attrs}", all); break;
            case "info":  _logger.LogInformation("{@attrs}", all); break;
            case "warn":  _logger.LogWarning("{@attrs}", all); break;
            case "error": _logger.LogError("{@attrs}", all); break;
            default:      _logger.LogInformation("{@attrs}", all); break;
        }
    }

    public static void LogError(string @event, Exception ex, Dictionary<string, object> attrs)
    {
        var all = Merge(new Dictionary<string, object>
        {
            ["errorName"] = ex.GetType().Name,
            ["errorMessage"] = ex.Message,
            ["errorStack"] = ex.StackTrace ?? ""
        }, attrs);

        Log("error", @event, all, "Operation failed");
    }

    // helpers: Env(), Merge() omitted for brevity
}
```

Minimal usage example:

```csharp
UnityObservability.Init(environment: "preview", serviceVersion: Application.version);

UnityObservability.Log("info", "unity.session.joined", new Dictionary<string, object>
{
    ["sessionId"] = sessionId,
    ["roomCode"] = roomCode,
    ["component"] = "networking"
});

try
{
    SendBufferedLogs();
}
catch (Exception ex)
{
    UnityObservability.LogError("unity.telemetry.export.failed", ex, new Dictionary<string, object>
    {
        ["retryCount"] = retryCount,
        ["sessionId"] = sessionId
    });
}
```

## Validation Checklist (Definition of Done)

Unity observability work is considered complete when:

- Logs are visible in Grafana Explore using `{service_name="unity-client"}`.
- Required schema fields exist for all emitted records.
- Event names follow the defined naming convention.
- `requestId` or another correlation field exists on operational events.
- Error logs include normalized error fields.
- No secrets or disallowed PII are present in sampled logs.

## Related Docs

- `infra/docker/observability/observability.md`
