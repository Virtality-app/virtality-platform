import { afterEach, describe, expect, it, vi } from 'vitest'
import { clientLog, errorAttributes, errorCodeOf } from './client-log'

const mocks = vi.hoisted(() => ({
  write: vi.fn(),
  getORPC: vi.fn(),
}))

vi.mock('@virtality/react-query', () => ({ getORPC: mocks.getORPC }))

afterEach(() => vi.clearAllMocks())

describe('clientLog', () => {
  it('sends the record without undefined attributes', () => {
    mocks.write.mockResolvedValue(undefined)
    mocks.getORPC.mockReturnValue({
      clientLog: { write: { call: mocks.write } },
    })
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    clientLog.warn('console.session_end.no_session', {
      trigger: 'end',
      patientSessionId: undefined,
    })

    expect(mocks.write).toHaveBeenCalledWith({
      level: 'warn',
      event: 'console.session_end.no_session',
      attributes: { trigger: 'end' },
    })
  })

  it('cuts long strings so the server does not drop the record', () => {
    mocks.write.mockResolvedValue(undefined)
    mocks.getORPC.mockReturnValue({
      clientLog: { write: { call: mocks.write } },
    })

    clientLog.info('console.session_end.received', { note: 'x'.repeat(5000) })

    expect(mocks.write.mock.calls[0][0].attributes.note).toHaveLength(2000)
  })

  it('never throws, before setup or when the request fails', async () => {
    mocks.getORPC.mockImplementation(() => {
      throw new Error('ORPC not available')
    })
    expect(() => clientLog.info('console.session_end.received')).not.toThrow()

    mocks.getORPC.mockReturnValue({
      clientLog: { write: { call: vi.fn().mockRejectedValue(new Error('x')) } },
    })
    expect(() => clientLog.info('console.session_end.received')).not.toThrow()
  })
})

describe('errorAttributes', () => {
  it('carries the oRPC code, name and message', () => {
    const error = Object.assign(
      new Error('Patient session already completed'),
      {
        code: 'CONFLICT',
      },
    )

    expect(errorCodeOf(error)).toBe('CONFLICT')
    expect(errorAttributes(error)).toMatchObject({
      errorCode: 'CONFLICT',
      errorName: 'Error',
      errorMessage: 'Patient session already completed',
    })
  })

  it('handles values that are not errors', () => {
    expect(errorAttributes('boom')).toMatchObject({
      errorCode: undefined,
      errorMessage: 'boom',
    })
  })
})
