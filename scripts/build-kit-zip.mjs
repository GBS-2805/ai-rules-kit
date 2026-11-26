/*
  Build the drop-in kit zip, and check it is what was handed out.

    node scripts/build-kit-zip.mjs                    build and write the archive
    node scripts/build-kit-zip.mjs --verify-published [url] [--verify-mirror]
                                                     fetch the distributed copies and
                                                     compare them with the built bytes
    bun run kit:release                               the above — run before handing out a link

  The whole bump-and-release ritual — version, site copies list, deploy, verify — is
  docs/AI-RULES-KIT-RELEASE.md.

  The site is the release gate. The GitHub mirror is checked only with --verify-mirror: it
  is a second copy of the same file, so a mirror that lags must not be able to veto a
  release the site channels already prove.

  Tracked inputs, all under starter/:
    ai-rules/                the kit itself, frozen while the pilot runs
    drop-in/ARCHIVE-VERSION  this archive's version — the only place it is written
    drop-in/HANDOFF.md       the installer's instructions, {{VERSION}} substituted in
    drop-in/AGENTS.template.md  the pointer, named template so unzip cannot clobber one

  Guards, in the order they can fail usefully:
    1. two independent builds of the same inputs must produce identical bytes;
    2. the content must hang together — no leftover placeholder, the handoff must quote the
       pointer block the template ships, and every shipped file must have a row in the
       handoff's table;
    3. with --verify-published, the bytes served at each URL must be those bytes.
  Guards 1-2 run before the archive is written; a check after writeFileSync cannot stop a
  bad one from shipping. Guard 3 runs after, because it makes a claim about the network
  copies rather than about this file — and it is the only statement about what was handed
  out: a hash committed beside the zip can be wrong in the same commit, a fetched copy
  cannot.
*/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createZip, readZip } from './zip.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const kit = path.join(root, 'starter/ai-rules')
const dropIn = path.join(root, 'starter/drop-in')
const read = (dir, name) => readFileSync(path.join(dir, name), 'utf8')
const fail = (message) => {
  throw new Error(message)
}
const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex')

const SITE = 'https://ai-rules-delivery-modes-a4rzaa.freebuff.site'
// The public mirror: one committed copy of the archive per version, so this path is
// version-pinned the way the site's versioned path is, and a reader can diff it against the
// builder here. Recorded as a constant rather than a file: it is the repo, not an id.
const MIRROR = 'https://raw.githubusercontent.com/GBS-2805/ai-rules-kit/main'
const mirrorUrl = (name) => `${MIRROR}/artifacts/kit/${name}`

const version = read(dropIn, 'ARCHIVE-VERSION').trim()
if (!/^\d+\.\d+\.\d+$/.test(version)) fail(`starter/drop-in/ARCHIVE-VERSION is not x.y.z: ${version}`)
const out = path.join(root, `artifacts/kit/ai-rules-kit-v${version}.zip`)

const fromKit = ['AI-RULES.md', 'AI-RULES-FIX.md', 'AI-RULES-CODE-REVIEW.md', 'AI-RULES-UI-REVIEW.md', 'verify-ai-rules.mjs', 'START-HERE.md', 'VERSION']

function buildOnce() {
  const handoff = read(dropIn, 'HANDOFF.md').split('{{VERSION}}').join(version)
  const entries = [
    ...fromKit.map((name) => ({ name, data: readFileSync(path.join(kit, name)) })),
    { name: 'PROJECT.template.md', data: readFileSync(path.join(kit, 'PROJECT.md')) },
    { name: 'CLAUDE.template.md', data: readFileSync(path.join(kit, 'CLAUDE.md')) },
    { name: 'AGENTS.template.md', data: Buffer.from(read(dropIn, 'AGENTS.template.md')) },
    { name: 'HANDOFF.md', data: Buffer.from(handoff) },
  ].sort((a, b) => (a.name < b.name ? -1 : 1))
  return createZip(entries)
}

// 1. Same inputs, same bytes — twice, so reproducibility is a check and not a memory.
const first = buildOnce()
const second = buildOnce()
if (!first.equals(second)) fail('two builds of the same inputs produced different bytes')

// 2. The content has to hold together.
const stored = readZip(first)
const shipped = stored.find((entry) => entry.name === 'HANDOFF.md')?.data.toString()
const template = stored.find((entry) => entry.name === 'AGENTS.template.md')?.data.toString()
if (!shipped || !template) fail('HANDOFF.md or AGENTS.template.md missing from the archive')
if (shipped.includes('{{')) fail('HANDOFF.md still carries a placeholder')

// The pointer block is quoted in HANDOFF and shipped in the template. They drifted once —
// the handoff told an installer to append one sentence while the template carried another,
// so a repo could be told that two different files win on project facts, three lines apart.
const pointerBlock = template.slice(template.indexOf('Precedence:')).trimEnd()
if (!shipped.includes(pointerBlock)) fail('HANDOFF.md does not quote the pointer block AGENTS.template.md ships')

// Every file in the archive needs a row in the handoff's table. The entry list is code and
// the instructions are prose, so adding a file to fromKit can otherwise ship an archive
// whose reader is never told where it goes. Only the table counts: the handoff names files
// in passing all over ("add the failing steps to AI-RULES-FIX.md"), and a mention in prose
// is not an instruction about what to do with the file that just appeared in the zip.
// HANDOFF.md has no row of its own — the last row names it as "this file".
const tableListed = new Set()
for (const line of shipped.split('\n')) {
  if (!line.startsWith('|')) continue
  const firstCell = line.split('|')[1] ?? ''
  for (const [, name] of firstCell.matchAll(/`([^`]+)`/g)) tableListed.add(name)
  if (/\bthis file\b/.test(firstCell)) tableListed.add('HANDOFF.md')
}
for (const { name } of stored) {
  if (!tableListed.has(name)) fail(`HANDOFF.md's table has no row for ${name}, which the archive ships`)
}

// The hash is reported, not pinned: a bump used to mean pasting this number into a file
// the build then compared against, which only ever proved the paste happened. What was
// handed out is established by fetching it in guard 3.
const hash = sha256(first)
mkdirSync(path.dirname(out), { recursive: true })
writeFileSync(out, first)
if (!readFileSync(out).equals(first)) fail('the file on disk is not the bytes that were checked')

console.log(`${path.relative(root, out)}: ${stored.length} files, ${first.length} bytes`)
console.log(`sha256 ${hash} — built twice, identical`)
console.log(stored.map((entry) => entry.name).join('  '))

// 3. Every copy people can download has to be those bytes. A hash committed beside the zip
// can be wrong in the same commit; a fetched copy cannot. No URL judges the two site paths,
// which are the gate; the mirror is named but not judged unless asked for.
const verifyAt = process.argv.indexOf('--verify-published')
if (verifyAt !== -1) {
  // A URL follows the flag when one is given; --verify-mirror may sit in that position.
  const next = process.argv[verifyAt + 1]
  const explicit = next && /^https?:\/\//.test(next) ? next : null
  const mirror = mirrorUrl(`ai-rules-kit-v${version}.zip`)

  // Naming one URL asks about that copy, not about the release. With no URL the two site
  // paths are the gate: the stable path because it is what people paste, the versioned one
  // because it is what this release's record points at. --verify-mirror adds the mirror
  // beside either set — naming a URL must not silently drop the check that was asked for.
  const targets = explicit
    ? [[explicit === mirror ? 'mirror' : 'argument', explicit]]
    : [
        ['site', `${SITE}/files/ai-rules-kit-v${version}.zip`],
        ['site (stable path)', `${SITE}/files/ai-rules-kit.zip`],
      ]
  if (process.argv.includes('--verify-mirror') && !targets.some(([, url]) => url === mirror)) {
    targets.push(['mirror', mirror])
  }

  // One line, printed exactly when the mirror is not among the targets — including the case
  // where the URL named as the argument already is the mirror.
  if (!targets.some(([, url]) => url === mirror)) {
    console.log(`mirror not checked (--verify-mirror): ${mirror}`)
  }

  const problems = []
  for (const [channel, url] of targets) {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) {
      problems.push({ mirror: channel === 'mirror', text: `${channel}: GET ${url} answered ${response.status}` })
      continue
    }
    const served = Buffer.from(await response.arrayBuffer())
    if (!served.equals(first)) {
      problems.push({
        mirror: channel === 'mirror',
        text: `${channel}: ${url}\n  serves ${served.length} bytes, ${sha256(served)}\n  built  ${first.length} bytes, ${hash}`,
      })
      continue
    }
    console.log(`verified ${channel}: ${served.length} bytes, identical — ${url}`)
  }

  // A mirror-only failure is not a release failure: only the copy that needs a manual upload
  // lags. Say which is which, and exit with a status rather than a thrown stack so the
  // sentence telling the operator what to do is the last thing on screen.
  if (problems.length) {
    console.error(`\n${problems.map((problem) => problem.text).join('\n')}\n`)
    if (problems.some((problem) => !problem.mirror)) {
      console.error('That copy is not what this tree builds: republish before handing out the link.')
    } else {
      // "The site is fine" only when a site path was in fact checked and passed: naming the
      // mirror URL alone asked a narrower question.
      const lead = targets.some(([channel]) => channel !== 'mirror') ? 'The site is fine; the ' : 'The '
      console.error(`${lead}mirror is behind. Commit the new zip to the mirror (step 7), then verify again.`)
    }
    process.exitCode = 1
  }
}
