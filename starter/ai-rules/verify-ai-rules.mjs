/*
  Check an installed AI-rules kit without dependencies.

    node verify-ai-rules.mjs

  Verifies the canonical files, pointer targets, precedence lines, Cursor
  frontmatter, filled project facts, and that CI commands match package.json.
  Exit code 1 means the install is broken or incomplete.
*/
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const failures = []
const notes = []
const read = (rel) => (fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel), 'utf8') : null)
const fail = (msg) => failures.push(msg)
const ok = (msg) => notes.push(msg)

for (const file of ['AI-RULES.md', 'PROJECT.md']) {
  if (!read(file)) fail(`missing ${file}`)
}

const project = read('PROJECT.md')
if (project) {
  const placeholders = project.match(/<[^>\n]+>/g)
  if (placeholders) fail(`PROJECT.md still has placeholders: ${[...new Set(placeholders)].join(', ')}`)
  else ok('PROJECT.md is filled in')
}

const pointers = ['CLAUDE.md', 'AGENTS.md', '.cursor/rules/ai-rules.mdc', '.github/copilot-instructions.md']
const present = pointers.filter((p) => read(p) !== null)
if (!present.length) fail('no pointer files found (CLAUDE.md, AGENTS.md, .cursor/rules/ai-rules.mdc, .github/copilot-instructions.md)')

for (const file of present) {
  const text = read(file)
  if (!text.includes('Precedence:')) fail(`${file} has no precedence line`)
  if (!text.includes('AI-RULES.md')) fail(`${file} does not point at AI-RULES.md`)
  if (!text.includes('PROJECT.md')) fail(`${file} does not point at PROJECT.md`)
  if (file === 'CLAUDE.md') {
    for (const match of text.matchAll(/^@([A-Za-z0-9./_-]+\.md)$/gm)) {
      if (!fs.existsSync(path.join(root, match[1]))) fail(`CLAUDE.md imports missing ${match[1]}`)
    }
  }
  if (file.endsWith('.mdc')) {
    const front = text.match(/^---\n([\s\S]*?)\n---/)
    if (!front) fail(`${file} has no frontmatter`)
    else if (!/^alwaysApply:\s*true$/m.test(front[1])) fail(`${file} is not alwaysApply: true`)
    else ok('Cursor rule frontmatter is valid')
  }
}
if (present.length) ok(`${present.length} pointer file(s) resolve`)

const workflow = read('.github/workflows/ci.yml')
if (workflow) {
  if (!/^\s{2}verify:/m.test(workflow)) fail('CI has no job named verify')
  if (!/^\s*pull_request:/m.test(workflow)) fail('CI does not run on pull_request')
  if (!/name:\s*verify\b/.test(workflow)) fail('CI job display name is not verify')
  const env = Object.fromEntries([...workflow.matchAll(/^\s{2}(INSTALL|TYPECHECK|TEST|BUILD):\s*(.+)$/gm)].map((m) => [m[1], m[2].trim()]))
  if (Object.keys(env).length !== 4) fail('CI is missing one of INSTALL/TYPECHECK/TEST/BUILD')
  const pkg = read('package.json')
  if (pkg) {
    const scripts = JSON.parse(pkg).scripts ?? {}
    let mapped = 0
    for (const [key, command] of Object.entries(env)) {
      const run = command.match(/^npm run ([\w:-]+)$/)?.[1]
      const bare = command === 'npm test' ? 'test' : null
      const script = run ?? bare
      if (!script) continue
      mapped += 1
      if (!(script in scripts)) fail(`CI ${key} runs "${script}", which package.json does not define`)
    }
    if (env.INSTALL === 'npm ci' && !fs.existsSync(path.join(root, 'package-lock.json'))) fail('CI runs npm ci but package-lock.json is missing')
    if (!mapped) notes.push('CI commands use no npm scripts; mapping not checked')
    else if (!failures.some((f) => f.startsWith('CI '))) ok('CI commands match package.json')
  } else {
    notes.push('no package.json; CI command mapping not checked')
  }
} else {
  notes.push('no CI workflow (optional)')
}

for (const file of ['AI-RULES-FIX.md', 'AI-RULES-CODE-REVIEW.md', 'AI-RULES-UI-REVIEW.md']) {
  const text = read(file)
  if (text && !text.includes('AI-RULES.md')) fail(`${file} does not point at AI-RULES.md`)
}

for (const line of notes) console.log(`ok  ${line}`)
for (const line of failures) console.error(`FAIL ${line}`)
if (failures.length) {
  console.error(`\n${failures.length} problem(s) in ${root}`)
  process.exit(1)
}
console.log(`\nkit ok in ${root}`)
