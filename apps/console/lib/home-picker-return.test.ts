import { describe, expect, it } from 'vitest'
import {
  cancelHrefFor,
  homePickerHref,
  readHomePickerSeed,
  readHomePickerTab,
  returnHrefWithChoice,
  withoutHomePickerParams,
  withReturnTo,
} from './home-picker-return'

describe('homePickerHref', () => {
  it('carries what is already picked', () => {
    expect(
      homePickerHref({ patientId: 'p1', programId: null, deviceId: 'd1' }),
    ).toBe('/?patient=p1&device=d1')
  })

  it('is the plain dashboard when nothing is picked', () => {
    expect(homePickerHref({})).toBe('/')
  })

  it('carries a picked game', () => {
    expect(
      homePickerHref({ patientId: 'p1', gameId: 'g1', deviceId: 'd1' }, 'game'),
    ).toBe('/?patient=p1&game=g1&device=d1&what=games')
  })

  it('keeps the Games tab open when no game is picked yet', () => {
    expect(homePickerHref({ patientId: 'p1' }, 'game')).toBe(
      '/?patient=p1&what=games',
    )
  })
})

describe('readHomePickerSeed', () => {
  it('reads only the picks present', () => {
    expect(
      readHomePickerSeed(new URLSearchParams('program=r1&tour=session')),
    ).toEqual({ programId: 'r1' })
  })

  it('keeps only the game when a URL picks a program and a game', () => {
    expect(
      readHomePickerSeed(new URLSearchParams('patient=p1&program=r1&game=g1')),
    ).toEqual({ patientId: 'p1', gameId: 'g1' })
  })

  it('leaves other params when the picks are dropped', () => {
    expect(
      withoutHomePickerParams(
        new URLSearchParams('patient=p1&tour=session&device=d1'),
      ),
    ).toBe('tour=session')
  })
})

describe('readHomePickerTab', () => {
  it('opens Programs by default', () => {
    expect(readHomePickerTab(new URLSearchParams('patient=p1'))).toBe('program')
  })

  it('opens Games when asked, or when a game is picked', () => {
    expect(readHomePickerTab(new URLSearchParams('what=games'))).toBe('game')
    expect(readHomePickerTab(new URLSearchParams('game=g1'))).toBe('game')
  })

  it('reads a picked game into the seed and drops the tab with the picks', () => {
    expect(
      readHomePickerSeed(new URLSearchParams('game=g1&what=games')),
    ).toEqual({ gameId: 'g1' })
    expect(
      withoutHomePickerParams(new URLSearchParams('game=g1&what=games&x=1')),
    ).toBe('x=1')
  })
})

describe('returning from a create page', () => {
  it('keeps the Games tab and game across a new patient', () => {
    const link = withReturnTo(
      '/patients/new',
      homePickerHref({ gameId: 'g1', deviceId: 'd1' }, 'game'),
    )
    const search = link.slice(link.indexOf('?'))

    expect(returnHrefWithChoice(search, 'patientId', 'p2')).toBe(
      '/?game=g1&device=d1&what=games&patient=p2',
    )
  })

  it('a new program replaces a picked game and the Games tab', () => {
    const link = withReturnTo(
      '/programs/new',
      homePickerHref({ patientId: 'p1', gameId: 'g1' }, 'game'),
    )
    const search = link.slice(link.indexOf('?'))

    expect(returnHrefWithChoice(search, 'programId', 'r9')).toBe(
      '/?patient=p1&program=r9',
    )
  })

  it('goes back to the dashboard with the new item added to the picks', () => {
    const link = withReturnTo(
      '/programs/new',
      homePickerHref({ patientId: 'p1' }),
    )
    const search = link.slice(link.indexOf('?'))

    expect(returnHrefWithChoice(search, 'programId', 'r9')).toBe(
      '/?patient=p1&program=r9',
    )
  })

  it('replaces an earlier pick of the same kind', () => {
    const link = withReturnTo(
      '/patients/new?tour=patient',
      homePickerHref({ patientId: 'p1', deviceId: 'd1' }),
    )
    const search = link.slice(link.indexOf('?'))

    expect(returnHrefWithChoice(search, 'patientId', 'p2')).toBe(
      '/?patient=p2&device=d1',
    )
  })

  it('stays put when the page was not opened from the dashboard', () => {
    expect(returnHrefWithChoice('', 'patientId', 'p2')).toBeNull()
    expect(
      returnHrefWithChoice('?returnTo=%2Fpatients', 'patientId', 'p2'),
    ).toBeNull()
  })

  it('never returns to another site', () => {
    expect(
      returnHrefWithChoice(
        `?returnTo=${encodeURIComponent('//evil.example/?x=1')}`,
        'patientId',
        'p2',
      ),
    ).toBeNull()
    expect(
      returnHrefWithChoice(
        `?returnTo=${encodeURIComponent('https://evil.example/')}`,
        'deviceId',
        'd2',
      ),
    ).toBeNull()
  })
})

describe('cancelling a create page', () => {
  it('goes back to the dashboard with the earlier picks', () => {
    const link = withReturnTo(
      '/patients/new',
      homePickerHref({ patientId: 'p1', programId: 'r1' }),
    )
    const search = link.slice(link.indexOf('?'))

    expect(cancelHrefFor(search, '/patients')).toBe('/?patient=p1&program=r1')
  })

  it('uses the fallback when not opened from the dashboard', () => {
    expect(cancelHrefFor('', '/patients')).toBe('/patients')
    expect(cancelHrefFor('?returnTo=%2Fpatients', '/patients')).toBe(
      '/patients',
    )
  })

  it('never cancels to another site', () => {
    expect(
      cancelHrefFor(
        `?returnTo=${encodeURIComponent('//evil.example/')}`,
        '/programs',
      ),
    ).toBe('/programs')
  })
})
