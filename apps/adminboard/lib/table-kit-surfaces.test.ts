// @vitest-environment node

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const adminboardRoot = fileURLToPath(new URL('..', import.meta.url))

function readAdminboardFile(relativePath: string): string {
  return readFileSync(join(adminboardRoot, relativePath), 'utf8')
}

function listTsxFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return listTsxFiles(path)
    return entry.name.endsWith('.tsx') && !entry.name.includes('.test.')
      ? [path]
      : []
  })
}

/** Small tables inside a chart or card, not lists of records. */
const OWN_TABLE_EXCEPTIONS = [
  'components/dashboard/effectiveness-comparison-chart.tsx',
  'components/dashboard/overview/session-mix-card.tsx',
]

function expectSharedDataTableKit(source: string) {
  expect(source).toMatch(/@virtality\/ui\/components\/data-table/)
  expect(source).not.toMatch(/@\/components\/tables\/data-table/)
  expect(source).not.toMatch(/@\/components\/tables\/tanstack-table/)
}

function expectSharedTableConfiguration(source: string) {
  expect(
    source.includes('@virtality/ui/lib/table-defaults') ||
      source.includes('@virtality/ui/lib/use-resource-table') ||
      source.includes('useResourceTable'),
  ).toBe(true)
}

function expectFetchLoading(source: string) {
  expect(source).toMatch(/isPending/)
  expect(source).toMatch(/isLoading=\{isPending\}/)
}

describe('adminboard table kit migration', () => {
  it('draws every list of records with DataTable', () => {
    const ownTables = ['components', 'app']
      .flatMap((directory) => listTsxFiles(join(adminboardRoot, directory)))
      .filter((path) =>
        /@virtality\/ui\/components\/table'|@\/components\/ui\/table|<table\b/.test(
          readFileSync(path, 'utf8'),
        ),
      )
      .map((path) => relative(adminboardRoot, path))
      .sort()

    expect(ownTables).toEqual(OWN_TABLE_EXCEPTIONS)
  })

  it.each([
    'components/bucket/bucket-browser-table.tsx',
    'components/customer/customer-profile-subscriptions.tsx',
    'components/dashboard/clinicians/clinician-table.tsx',
    'components/dashboard/sessions/session-log-table.tsx',
    'components/email/audiences/email-audience-table.tsx',
    'components/email/email-table.tsx',
    'components/email/opt-outs/email-opt-out-table.tsx',
    'components/provisioned-device/provisioned-device-list.tsx',
  ])('lists %s with the shared kit and EmptyState', (relativePath) => {
    const source = readAdminboardFile(relativePath)

    expectSharedDataTableKit(source)
    expectSharedTableConfiguration(source)
    expect(source).toMatch(/<EmptyState/)
  })

  it.each([
    ['exercises', 'components/resources/exercises/exercise-table.tsx'],
    ['tester-code', 'components/tester-code/tester-code-table.tsx'],
    [
      'trial-redeem-code',
      'components/trial-redeem-code/trial-redeem-code-table.tsx',
    ],
    [
      'coupon-library',
      'components/coupon-library/coupon-promotion-code-table.tsx',
    ],
  ])(
    'migrates %s resource table to shared kit with fetch loading',
    (_, relativePath) => {
      const tableSource = readAdminboardFile(relativePath)

      expectSharedDataTableKit(tableSource)
      expectSharedTableConfiguration(tableSource)
      expectFetchLoading(tableSource)
      expect(tableSource).not.toMatch(/Loading\.\.\./)
    },
  )
})
