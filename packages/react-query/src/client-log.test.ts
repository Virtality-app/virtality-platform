import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  write: vi.fn(),
  writeAdminboard: vi.fn(),
  getORPC: vi.fn(),
}))

vi.mock('./orpc.js', () => ({ getORPC: mocks.getORPC }))

const { createClientLog, errorAttributes, errorCodeOf } =
  await import('./client-log.ts')

const orpcWith = (write = mocks.write) => ({
  clientLog: {
    write: { call: write },
    writeAdminboard: { call: mocks.writeAdminboard },
  },
})

afterEach(() => vi.clearAllMocks())

describe('createClientLog', () => {
  it('sends the record without undefined attributes', () => {
    mocks.write.mockResolvedValue(undefined)
    mocks.getORPC.mockReturnValue(orpcWith())
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    createClientLog('write').warn('console.session_end.no_session', {
      trigger: 'end',
      patientSessionId: undefined,
    })

    expect(mocks.write).toHaveBeenCalledWith({
      level: 'warn',
      event: 'console.session_end.no_session',
      attributes: { trigger: 'end' },
    })
  })

  it("sends through the app's own procedure", () => {
    mocks.writeAdminboard.mockResolvedValue(undefined)
    mocks.getORPC.mockReturnValue(orpcWith())

    createClientLog('writeAdminboard').info('adminboard.page.render.failed')

    expect(mocks.writeAdminboard).toHaveBeenCalledOnce()
    expect(mocks.write).not.toHaveBeenCalled()
  })

  it('cuts long strings so the server does not drop the record', () => {
    mocks.write.mockResolvedValue(undefined)
    mocks.getORPC.mockReturnValue(orpcWith())

    createClientLog('write').info('console.session_end.received', {
      note: 'x'.repeat(5000),
    })

    expect(mocks.write.mock.calls[0][0].attributes.note).toHaveLength(2000)
  })

  it('never throws, before setup or when the request fails', async () => {
    const log = createClientLog('write')
    mocks.getORPC.mockImplementation(() => {
      throw new Error('ORPC not available')
    })
    expect(() => log.info('console.session_end.received')).not.toThrow()

    mocks.getORPC.mockReturnValue(
      orpcWith(vi.fn().mockRejectedValue(new Error('x'))),
    )
    expect(() => log.info('console.session_end.received')).not.toThrow()
  })
})

describe('errorAttributes', () => {
  it('carries the oRPC code, status, name and message', () => {
    const error = Object.assign(
      new Error('Patient session already completed'),
      { code: 'CONFLICT', status: 409 },
    )

    expect(errorCodeOf(error)).toBe('CONFLICT')
    expect(errorAttributes(error)).toMatchObject({
      errorCode: 'CONFLICT',
      errorStatus: 409,
      errorName: 'Error',
      errorMessage: 'Patient session already completed',
    })
  })

  it('handles values that are not errors', () => {
    expect(errorAttributes('boom')).toMatchObject({
      errorCode: undefined,
      errorStatus: undefined,
      errorMessage: 'boom',
    })
  })
})
