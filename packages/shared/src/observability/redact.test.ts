import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppLogger, describeFields } from './index.ts'

describe('logger redaction', () => {
  const lines: string[] = []

  beforeEach(() => {
    vi.stubEnv('OTEL_LOGS_ENABLED', 'false')
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      lines.push(line)
    })
  })
  afterEach(() => {
    lines.length = 0
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  const log = (attributes: Record<string, unknown>) => {
    createAppLogger({ serviceName: 'redact-test' }).info('test.event', {
      ...attributes,
    })
    return JSON.parse(lines.at(-1)!) as Record<string, unknown>
  }

  it.each([
    'password',
    'newPassword',
    'accessToken',
    'x-api-key',
    'STRIPE_SECRET',
    'Authorization',
    'set-cookie',
    'credential',
  ])('hides the value of %s', (name) => {
    expect(log({ [name]: 's3cret' })[name]).toBe('[redacted]')
  })

  it('hides secrets nested in objects, arrays and JSON text', () => {
    const iceServers = [{ urls: ['turn:x'], username: 'u', credential: 's3c' }]

    log({
      object: { iceServers },
      text: JSON.stringify({ iceServers }),
      nestedText: JSON.stringify({ body: JSON.stringify({ iceServers }) }),
      truncated: JSON.stringify({ iceServers }).slice(0, -3),
    })

    expect(lines[0]).not.toContain('s3c')
    expect(lines[0]).toContain('turn:x')
  })

  it('keeps counts, flags, ids and ordinary text', () => {
    const attributes = {
      tokenCount: 3,
      hasPassword: true,
      roomCode: 'room-1',
      bigId: '{"id":12345678901234567890}',
      note: '[auth] invalid token: expired',
    }
    expect(log(attributes)).toMatchObject(attributes)
  })

  it('keeps the name, message and stack of an error', () => {
    const { error } = log({ error: new TypeError('boom') })
    expect(JSON.parse(error as string)).toMatchObject({
      name: 'TypeError',
      message: 'boom',
      stack: expect.stringContaining('boom'),
    })
  })

  it('logs circular, BigInt, binary and invalid date values without throwing', () => {
    const circular: Record<string, unknown> = { id: 1n }
    circular.self = circular
    circular.bytes = new Uint8Array(4)
    circular.at = new Date(NaN)

    expect(JSON.parse(log({ circular }).circular as string)).toEqual({
      id: '1',
      self: '[circular]',
      bytes: '[binary 4 bytes]',
      at: null,
    })
  })
})

describe('describeFields', () => {
  it('lists field names without values', () => {
    expect(
      describeFields({
        patientId: 'p1',
        startedAt: new Date(),
        ids: ['a', 'b'],
        empty: [],
        data: [{ reps: 1 }, { reps: 2, notes: 'private' }],
      }),
    ).toEqual([
      'patientId',
      'startedAt',
      'ids[]',
      'empty[]',
      'data[].reps',
      'data[].notes',
    ])
  })

  it('stops at 50 names and three levels', () => {
    const wide = Object.fromEntries(
      Array.from({ length: 200 }, (_, i) => [`field${i}`, i]),
    )
    expect(describeFields(wide)).toHaveLength(50)
    expect(describeFields({ a: { b: { c: { d: 1 } } } })).toEqual(['a.b.c'])
  })

  it.each([undefined, null, 'text', 5])('is empty for %s', (input) => {
    expect(describeFields(input)).toEqual([])
  })
})
