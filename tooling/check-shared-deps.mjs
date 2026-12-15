// Every dependency that more than one workspace package uses has one version,
// in the `catalog` of pnpm-workspace.yaml. This fails when a package names its
// own version instead, peer dependencies included.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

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
    problems.push(`${file}: ${field}.${name} is "${version}", use "catalog:"`)
  }
}

if (problems.length > 0) {
  console.error(`Shared dependency versions drifted:\n\n${problems.join('\n')}`)
  process.exit(1)
}
console.log('Shared dependency versions agree')
