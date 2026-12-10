import { describe, expect, it } from 'vitest'
import {
  parseBooleanFlag,
  resolveBillingFeatureEnabled,
} from './billing-feature.ts'

describe('parseBooleanFlag', () => {
  it.each([
    ['true', true],
    ['1', true],
    [' TRUE ', true],
    ['false', false],
    ['0', false],
    ['', undefined],
    ['yes', undefined],
    [undefined, undefined],
  ])('%j -> %s', (value, expected) => {
    expect(parseBooleanFlag(value)).toBe(expected)
  })
})

describe('resolveBillingFeatureEnabled', () => {
  it.each([
    ['production', undefined, false],
    ['preview', undefined, true],
    [undefined, undefined, true],
    ['production', 'true', true],
    ['preview', '0', false],
    ['production', 'yes', false],
    ['preview', '', true],
  ])('%s + flag %j -> %s', (env, flag, expected) => {
    expect(resolveBillingFeatureEnabled(env, flag)).toBe(expected)
  })
})
