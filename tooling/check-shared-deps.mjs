// Every dependency that more than one workspace package uses has one version,
// in the `catalog` of pnpm-workspace.yaml. This fails when a package names its
// own version instead, peer dependencies included.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// Versions that already differed when this check was added. Do not add to this
// list: align the versions, move the dependency to the catalog, and delete its
// entry here.
const KNOWN_DRIFT = {
  '@hookform/resolvers': ['5.1.0', '5.2.1', '5.2.2'],
  '@prisma/client': ['7.2.0', '7.10.0'],
  '@radix-ui/react-checkbox': ['1.3.2', '1.3.3'],
  '@radix-ui/react-dropdown-menu': ['2.1.12', '2.1.16'],
  '@radix-ui/react-label': ['2.1.7', '2.1.8'],
  '@radix-ui/react-select': ['2.2.2', '2.2.6'],
  '@radix-ui/react-slot': ['1.2.3', '1.2.4'],
  '@types/node': ['20.19.43', '25.3.3', '25.6.0'],
  eslint: ['9', '9.39.1', '9.39.2', '^9.0.0'],
  'lucide-react': ['0.487.0', '0.511.0', '0.544.0'],
  motion: ['12.15.0', '12.23.25'],
  prisma: ['7.2.0', '7.10.0'],
  'react-day-picker': ['9.14.0', '10.0.1'],
  'react-hook-form': ['7.57.0', '7.62.0', '7.68.0'],
  sonner: ['2.0.5', '2.0.7'],
  'tailwind-merge': ['3.2.0', '3.3.0', '3.4.0'],
  tsx: ['4.20.6', '4.21.0'],
}

const FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]

const manifests = execFileSync('git', ['ls-files', '*package.json'], {
  encoding: 'utf8',
})
  .trim()
  .split('\n')

/** Dependency name -> where it is declared and with which version. */
const uses = new Map()
for (const file of manifests) {
  const manifest = JSON.parse(readFileSync(file, 'utf8'))
  for (const field of FIELDS) {
    for (const [name, version] of Object.entries(manifest[field] ?? {})) {
      // `workspace:` is our own code. `npm:` installs a different package
      // under this name on purpose.
      if (/^(workspace|npm):/.test(version)) continue
      uses.set(name, [...(uses.get(name) ?? []), { file, field, version }])
    }
  }
}

const problems = []
for (const [name, declared] of uses) {
  if (new Set(declared.map(({ file }) => file)).size < 2) continue
  for (const { file, field, version } of declared) {
    if (version === 'catalog:') continue
    if (KNOWN_DRIFT[name]?.includes(version)) continue
    problems.push(`${file}: ${field}.${name} is "${version}", use "catalog:"`)
  }
}
for (const [name, versions] of Object.entries(KNOWN_DRIFT)) {
  const inUse = new Set(uses.get(name)?.map(({ version }) => version))
  const gone = versions.filter((version) => !inUse.has(version))
  if (gone.length > 0) {
    problems.push(
      `KNOWN_DRIFT.${name}: ${gone.join(', ')} is no longer used, remove it`,
    )
  }
  if (inUse.size === 1) {
    problems.push(`KNOWN_DRIFT.${name}: versions agree now, use the catalog`)
  }
}

if (problems.length > 0) {
  console.error(`Shared dependency versions drifted:\n\n${problems.join('\n')}`)
  process.exit(1)
}
console.log('Shared dependency versions agree')
