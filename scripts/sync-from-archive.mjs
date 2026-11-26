/*
  Fill this repo from the published archive.

    node scripts/sync-from-archive.mjs

  This repo is a copy, not a source: the archive the delivery site serves is what people
  download, so it is what this repo should hold. The script fetches the archive named by
  ARCHIVE-VERSION, files each entry where scripts/build-kit-zip.mjs reads it from, rebuilds
  it here, and throws unless the rebuild is byte-identical to what arrived. The workflow
  commits only on success, so a mirror commit is a claim that can be checked rather than a
  copy to be trusted.

  starter/ is cleared first. The builder only reads the files it names, so a file the archive
  drops would otherwise stay behind, the rebuild would still match, and the repo would keep
  claiming a file no version ships — green, and wrong.

  A bump is one edit to ARCHIVE-VERSION (after the site serves the new version): the new zip
  lands beside the old ones, which is why the older links keep working.
*/
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readZip } from './zip.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const SITE = 'https://ai-rules-delivery-modes-a4rzaa.freebuff.site'
const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex')

const version = readFileSync(path.join(root, 'ARCHIVE-VERSION'), 'utf8').trim()
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`ARCHIVE-VERSION is not x.y.z: ${version}`)

const url = `${SITE}/files/ai-rules-kit-v${version}.zip`
const response = await fetch(url, { cache: 'no-store' })
if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`)
const published = Buffer.from(await response.arrayBuffer())

// Clearing rather than overwriting is the difference between a mirror of the archive and a
// pile of every file an archive ever shipped.
rmSync(path.join(root, 'starter'), { recursive: true, force: true })

// The archive is flat, because it is unzipped at a repo root. The builder reads its inputs
// from starter/, so each entry is filed under the name the builder expects to find.
const staysNamed = new Set([
  'AI-RULES.md',
  'AI-RULES-FIX.md',
  'AI-RULES-CODE-REVIEW.md',
  'AI-RULES-UI-REVIEW.md',
  'verify-ai-rules.mjs',
  'START-HERE.md',
  'VERSION',
])
const filedAs = new Map([
  ['PROJECT.template.md', 'starter/ai-rules/PROJECT.md'],
  ['CLAUDE.template.md', 'starter/ai-rules/CLAUDE.md'],
  ['AGENTS.template.md', 'starter/drop-in/AGENTS.template.md'],
  ['HANDOFF.md', 'starter/drop-in/HANDOFF.md'],
])

const entries = readZip(published)
const written = []
for (const { name, data } of entries) {
  const target = staysNamed.has(name) ? path.join('starter/ai-rules', name) : filedAs.get(name)
  // An archive that ships something this script cannot place must stop the sync: guessing a
  // location would produce a tree that rebuilds to a different archive.
  if (!target) throw new Error(`the archive ships ${name}, which this script does not place`)
  mkdirSync(path.dirname(path.join(root, target)), { recursive: true })
  writeFileSync(path.join(root, target), data)
  written.push(target)
}
mkdirSync(path.join(root, 'starter/drop-in'), { recursive: true })
writeFileSync(path.join(root, 'starter/drop-in/ARCHIVE-VERSION'), `${version}\n`)

// The builder's own guards run here, then the one check it cannot make about itself: that
// what it produced is what people actually download.
execFileSync(process.execPath, [path.join(here, 'build-kit-zip.mjs')], { cwd: root, stdio: 'inherit' })
const rebuilt = readFileSync(path.join(root, `artifacts/kit/ai-rules-kit-v${version}.zip`))
if (!rebuilt.equals(published)) {
  throw new Error(`the rebuild is not the published archive: ${sha256(rebuilt)} vs ${sha256(published)}`)
}

console.log(`\nsynced ${version}: ${written.length + 1} source files, ${published.length} bytes`)
console.log(`sha256 ${sha256(published)} — the rebuild matches the published archive`)
