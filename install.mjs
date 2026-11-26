/*
  Install the AI rules kit into a project, from a checkout of this repo.

    node install.mjs <path-to-project>            install into that project
    node install.mjs <path> --dry-run             print the plan, write nothing
    node install.mjs <path> --claude --cursor --copilot
                                                 also add those pointer files

  This is the agent path: a chat pointed at this repo runs one command, then fills
  PROJECT.md from the target's real code. Nothing here is interactive, and no
  existing file is replaced except the kit's own.

  Never touched: the target's AGENTS.md (the precedence block is appended when it
  does not already name AI-RULES.md), PROJECT.md if it already exists, and
  anything else in the project.

  Works from the monorepo and from the published mirror, which keeps the same files
  in different folders.
*/
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const searchDirs = [path.join(here, 'starter/ai-rules'), path.join(here, 'starter/drop-in'), here]
const find = (file) => searchDirs.map((dir) => path.join(dir, file)).find((candidate) => existsSync(candidate))
const readKit = (file) => readFileSync(find(file), 'utf8')

const argv = process.argv.slice(2)
const dryRun = argv.includes('--dry-run')
const target = path.resolve(argv.find((arg) => !arg.startsWith('--')) ?? process.cwd())
const want = new Set(argv.filter((arg) => arg.startsWith('--')))

if (!existsSync(target) || !existsSync(path.join(target, '.'))) {
  console.error(`no such project: ${target}`)
  process.exit(1)
}

const done = []
const write = (rel, data) => {
  const out = path.join(target, rel)
  if (dryRun) {
    done.push(`would write ${rel}`)
    return
  }
  mkdirSync(path.dirname(out), { recursive: true })
  writeFileSync(out, data)
  done.push(`wrote ${rel}`)
}

// Kit-owned: always current, safe to replace. Optional role files are copied when
// this checkout carries them.
const required = ['AI-RULES.md', 'PROJECT.md', 'verify-ai-rules.mjs']
for (const file of required) {
  if (!find(file)) {
    console.error(`incomplete kit checkout: ${file} is not next to ${here}`)
    process.exit(1)
  }
}
for (const file of [...required, 'AI-RULES-FIX.md', 'AI-RULES-CODE-REVIEW.md', 'AI-RULES-UI-REVIEW.md', 'check-no-weakening.mjs']) {
  if (find(file)) write(file, readKit(file))
}

// The one page the agent must fill. Detected commands are a starting point, not a
// claim: every other placeholder stays, so the verifier still fails until the
// agent has read the project.
const commands = detectCommands(target)
if (commands && !dryRun) {
  const file = path.join(target, 'PROJECT.md')
  writeFileSync(file, readFileSync(file, 'utf8').replace(/^- \*\*Commands:\*\*.*$/m, `- **Commands:** ${commands}`))
  done.push('filled the Commands line from package.json')
} else if (commands) {
  done.push(`would fill the Commands line: ${commands}`)
}

// The pointer. An existing AGENTS.md keeps every byte it had; the precedence block
// is appended only when it does not already name the rules.
const agents = path.join(target, 'AGENTS.md')
const pointerPath = find('AGENTS.md') ?? find('AGENTS.template.md')
if (!pointerPath) {
  console.error('incomplete kit checkout: no AGENTS.md or AGENTS.template.md')
  process.exit(1)
}
const pointer = readFileSync(pointerPath, 'utf8')
if (!existsSync(agents)) {
  write('AGENTS.md', pointer)
} else if (readFileSync(agents, 'utf8').includes('AI-RULES.md')) {
  done.push('kept AGENTS.md (already names AI-RULES.md)')
} else {
  const block = pointer.slice(pointer.indexOf('Precedence:')).trimEnd()
  write('AGENTS.md', `${readFileSync(agents, 'utf8').trimEnd()}\n\n${block}\n`)
}

for (const [flag, rel, from] of [
  ['--claude', 'CLAUDE.md', 'CLAUDE.md'],
  ['--cursor', '.cursor/rules/ai-rules.mdc', '.cursor/rules/ai-rules.mdc'],
  ['--copilot', '.github/copilot-instructions.md', '.github/copilot-instructions.md'],
]) {
  if (!want.has(flag)) continue
  if (existsSync(path.join(target, rel))) done.push(`kept ${rel}`)
  else if (find(from)) write(rel, readKit(from))
  else done.push(`skipped ${rel} (this checkout has no ${from})`)
}

for (const line of done) console.log(line)
console.log(`\n${dryRun ? 'dry run: nothing written' : 'installed'} in ${target}`)
if (!dryRun) {
  console.log('next: fill PROJECT.md from the actual code, then run `node verify-ai-rules.mjs`')
  console.log('the verifier names every placeholder and pointer it still refuses')
}

function detectCommands(dir) {
  const pkgPath = path.join(dir, 'package.json')
  if (!existsSync(pkgPath)) return null
  let scripts = {}
  try {
    scripts = JSON.parse(readFileSync(pkgPath, 'utf8')).scripts ?? {}
  } catch {
    return null
  }
  const pm = ['bun.lock', 'bun.lockb'].some((file) => existsSync(path.join(dir, file)))
    ? 'bun'
    : existsSync(path.join(dir, 'pnpm-lock.yaml'))
      ? 'pnpm'
      : existsSync(path.join(dir, 'yarn.lock'))
        ? 'yarn'
        : 'npm'
  const install =
    pm === 'npm' ? (existsSync(path.join(dir, 'package-lock.json')) ? 'npm ci' : 'npm install') : `${pm} install`
  const run = (name) => (pm === 'npm' ? (name === 'test' ? 'npm test' : `npm run ${name}`) : `${pm} run ${name}`)
  const parts = [`install \`${install}\``]
  for (const name of ['dev', 'typecheck', 'test', 'build', 'lint']) {
    if (scripts[name]) parts.push(`${name} \`${run(name)}\``)
  }
  return parts.join(' · ')
}
