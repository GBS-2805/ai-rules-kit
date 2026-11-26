# AI rules kit

Rules for an AI coding chat, in plain Markdown, that work in any repo and any agent. They do
not make the code better; they make the agent predictable: it reads before writing, changes the
smallest thing, proves it, and tells you what it did not check.

**[Download the latest release →](https://github.com/GBS-2805/ai-rules-kit/releases/latest)**

That page is the link to hand out: `/releases/latest` always resolves to the newest release,
and each release carries its own archive as `ai-rules-kit-v<version>.zip`, named for the
version in the tag that release was cut from. No version is written into this file, so a bump
cannot leave it naming a file that was never published. The repo's
[`ARCHIVE-VERSION`](ARCHIVE-VERSION) is the version this tree holds: it moves with the sync
the next release is cut from, so until that release is published, `/releases/latest` still
hands out the previous one — complete, correct, and one bump behind. Scripted:

```sh
gh release download --repo GBS-2805/ai-rules-kit --pattern '*.zip'
```

The same bytes are committed here too, under a path that carries the version:

```sh
base=https://raw.githubusercontent.com/GBS-2805/ai-rules-kit/main
version=$(curl -fsSL "$base/ARCHIVE-VERSION" | tr -d '[:space:]')
curl -fsSL -o ai-rules-kit.zip "$base/artifacts/kit/ai-rules-kit-v${version}.zip"
```

## Install

1. Unzip the archive at the root of the repo the agent will work in.
2. Keep `AI-RULES.md`, `AI-RULES-FIX.md`, `AI-RULES-CODE-REVIEW.md`, `AI-RULES-UI-REVIEW.md`
   and `verify-ai-rules.mjs` at the root. `START-HERE.md`, `VERSION` and `HANDOFF.md` are for
   you, not the agent: keep them anywhere or delete them.
3. `PROJECT.template.md` → `PROJECT.md`. Replace every angle-bracket field with a real value
   and delete the brackets: the commands you actually run, what "done" means, the surfaces
   that must not move, the mistakes already paid for.
4. `AGENTS.template.md` → `AGENTS.md`, **only if the repo has none**. Already have one? Keep it
   and append everything from its `Precedence:` line to the end of the template — the
   precedence sentence, then the two general-rules lines. Append that whole block: taking "the
   last two lines" picks up the wrapped sentence and silently drops the precedence line.
   Replacing a repo's own `AGENTS.md` with an 8-line pointer throws away facts it paid for.
5. Claude Code only: `CLAUDE.template.md` → `CLAUDE.md`, or append its two `@` import lines
   and its `Precedence:` sentence to the one you have.
6. Check the install:

   ```sh
   node verify-ai-rules.mjs
   ```

   `kit ok` at the end means every surface the verifier knows about is installed. It fails on
   placeholders left in `PROJECT.md` on purpose, and there is no advisory mode: any `FAIL`
   exits 1. A repo whose pointer files name a different rules file, or whose CI keeps its own
   shape, will not reach `kit ok` without changing them — that is a decision to record in
   `PROJECT.md`, not an error to hide.
7. Hand it to a chat, with the repo open:

   ```
   Read AGENTS.md, then AI-RULES.md and PROJECT.md. Treat AI-RULES.md as a guardrail, not a rewrite. Tell me which mode this task is: build, fix, improve, review, or decide. Then work the loop: restate, read, smallest change, prove it, report what you ran and what you did not check. Do not refactor anything I did not ask about.
   ```

`HANDOFF.md` in the archive has the per-file table and the pointer and CI cases in full.

## What is in this repo

The archive is what people download, so the archive is what this repo holds: `sync` unpacks
the version in [`ARCHIVE-VERSION`](ARCHIVE-VERSION) from the delivery site, files it under
`starter/` where the builder reads it, rebuilds it, and commits only if the rebuild matches
byte for byte. Nothing is hand-copied into the mirror.

| Path | What it is |
|---|---|
| `starter/ai-rules/` | the kit sources the archive is built from |
| `starter/drop-in/` | the handoff text, the pointer template, `ARCHIVE-VERSION` |
| `scripts/build-kit-zip.mjs` | builds the archive; `--verify-published` checks a distributed copy |
| `scripts/sync-from-archive.mjs` | the sync described above |
| `.github/workflows/release.yml` | attaches the built zip to the GitHub release for a `v*` tag |
| `artifacts/kit/` | one archive per version, so an older link keeps working |

`VERSION` inside the archive is the kit's own version, not this repo's `ARCHIVE-VERSION`; the
filename carries the latter.

## Rebuild it yourself

No dependencies; Node 18 or later.

```sh
node scripts/build-kit-zip.mjs
```

It builds twice and compares the bytes, then checks the text hangs together: no leftover
`{{placeholder}}`, `HANDOFF.md` quoting the exact pointer block the template ships, and a row
in the handoff's table for every shipped file. Only then does it write
`artifacts/kit/ai-rules-kit-v<version>.zip`. A rebuild here reproduces the committed file byte
for byte — that is what the sync proves on every run.

To check a copy people have downloaded against a fresh build:

```sh
base=https://raw.githubusercontent.com/GBS-2805/ai-rules-kit/main
version=$(curl -fsSL "$base/ARCHIVE-VERSION" | tr -d '[:space:]')
node scripts/build-kit-zip.mjs --verify-published "$base/artifacts/kit/ai-rules-kit-v${version}.zip"
```

## Known failure, on purpose

A pointer file (`.cursor/rules/*.mdc`) whose frontmatter uses CRLF is reported as
`has no frontmatter`, although the file is valid. The check is wrong, not the file.

## Not this

Not a benchmark, and not an architecture: it changes how the agent works, not what the project
is. It does not replace a repo's own instructions — `PROJECT.md` and the repo's `AGENTS.md`
win on project facts.
