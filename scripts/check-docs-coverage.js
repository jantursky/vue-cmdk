#!/usr/bin/env node
// Fails when a name exported from the library's main entry is mentioned in neither
// the documentation site nor the README. It guards against total omission; it does
// not judge how well a name is documented.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const entry = join(root, 'packages/vue-cmdk/src/index.ts')
const docsDir = join(root, 'apps/docs/docs')
const readme = join(root, 'README.md')

/** Exported names of the entry, including `export { x as y }` (which exports `y`). */
export const exportNames = (source) => {
  const names = new Set()
  for (const match of source.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const raw of match[1].split(',')) {
      const spec = raw.trim().replace(/^type\s+/, '')
      if (spec === '') continue
      const parts = spec.split(/\s+as\s+/)
      names.add(parts[parts.length - 1].trim())
    }
  }
  for (const match of source.matchAll(/export\s+(?:declare\s+)?(?:const|function|class|type|interface)\s+(\w+)/g)) {
    names.add(match[1])
  }
  return [...names].sort()
}

const mdxFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    // Generated pages are gitignored and absent in CI, which runs this before the docs build.
    if (entry.isDirectory()) return entry.name === '_generated' ? [] : mdxFiles(path)
    return /\.mdx?$/.test(entry.name) ? [path] : []
  })

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const corpus = [readme, ...mdxFiles(docsDir)].map((file) => readFileSync(file, 'utf8')).join('\n')

const missing = exportNames(readFileSync(entry, 'utf8')).filter(
  (name) => !new RegExp(`\\b${escape(name)}\\b`).test(corpus),
)

if (missing.length > 0) {
  console.error(`Exports not mentioned in the docs or README (${missing.length}):`)
  for (const name of missing) console.error(`  - ${name}`)
  process.exit(1)
}

console.log(`Every public export is documented (${exportNames(readFileSync(entry, 'utf8')).length} checked).`)
