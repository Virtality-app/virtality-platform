import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

describe('orpc.procedure.failed', () => {
  let orpcHandler: (typeof import('./orpc-handler.ts'))['orpcHandler']

  beforeAll(async () => {
    vi.stubEnv('OTEL_LOGS_ENABLED', 'false')
    // The router reads these at import; nothing here connects to them.
    process.env.CDN_URL ??= 'https://cdn.example.test'
    process.env.SMTP_HOST ??= 'smtp.example.test'
    process.env.SMTP_USER ??= 'test'
    process.env.SMTP_PASS ??= 'test'
    ;({ orpcHandler } = await import('./orpc-handler.ts'))
  })
  afterEach(() => vi.restoreAllMocks())

  it('names the input fields, leaves their values out, and logs a 401 as info', async () => {
    const lines: string[] = []
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      lines.push(line)
    })

    // No session in the context, so the call is refused before any database work.
    const { response } = await orpcHandler.handle(
      new Request('http://localhost/rpc/pendingPasswordChange/startChange', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          json: { currentPassword: 'old-value', note: 'patient-value' },
        }),
      }),
      { prefix: '/rpc', context: {} as never },
    )

    expect(response?.status).toBe(401)
    const line = lines.find((l) => l.includes('orpc.procedure.failed'))
    expect(line).toBeDefined()
    expect(line).not.toContain('old-value')
    expect(line).not.toContain('patient-value')
    expect(JSON.parse(line!)).toMatchObject({
      level: 'info',
      procedure: 'pendingPasswordChange.startChange',
      statusCode: 401,
      inputFields: ['currentPassword', 'note'],
    })
  })
})
