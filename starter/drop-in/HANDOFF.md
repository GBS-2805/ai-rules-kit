# AI rules kit v0.2.3 — drop-in

Unzip at the repo root, put each file where the table says, fill one page, then hand the
repo to a chat with the message at the bottom.

The rules themselves are v0.2.0 and unchanged. v0.2.2 made the precedence line it tells you
to append the same sentence the `AGENTS.template.md` inside it carries — v0.2.1 shipped one
in the template and quoted another here, so an install could end up saying two different
files win on project facts. v0.2.3 replaced the claim that the verifier's failures on an
existing pointer file or CI are advisory: the verifier has no advisory mode.

## Where each file goes

| In this zip | Goes to | Read when |
|---|---|---|
| `AI-RULES.md` | repo root | every session — how to work |
| `PROJECT.md` (from `PROJECT.template.md`) | repo root | every session — this repo's facts |
| `AGENTS.md` (from `AGENTS.template.md`) | repo root | the pointer the agent opens first |
| `AI-RULES-FIX.md` | repo root | a named defect |
| `AI-RULES-CODE-REVIEW.md` | repo root | reviewing a diff |
| `AI-RULES-UI-REVIEW.md` | repo root | reviewing a rendered screen |
| `verify-ai-rules.mjs` | repo root | checking the install |
| `CLAUDE.template.md` | `CLAUDE.md`, Claude Code only | the pointer Claude reads |
| `START-HERE.md`, `VERSION`, this file | anywhere, or delete | for you, not the agent |

## The pointer: never clobber an existing AGENTS.md

No `AGENTS.md` in the repo? Rename `AGENTS.template.md` to `AGENTS.md`.

Already have one? Keep it, and append **everything from the `Precedence:` line to the end**
of `AGENTS.template.md` — the precedence sentence, then the two general-rules lines:

```
Precedence: direct user instruction > this file on project facts > `AI-RULES.md` on general behaviour.

General rules: `AI-RULES.md`. Project facts: this file — the kit expects them in
`PROJECT.md`; where the two disagree, this file wins.
```

Append that whole block. Taking "the last two lines" picks up the wrapped general-rules
sentence and silently drops the precedence line, which is the one the verifier requires.

A repo's own `AGENTS.md` holds facts it paid for. Replacing it with an 8-line pointer
throws them away — the failure this kit is meant to prevent.

## Claude Code, only if the repo uses it

No `CLAUDE.md`? Copy `CLAUDE.template.md` to `CLAUDE.md`.

Already have one? Append both its `@AI-RULES.md` / `@PROJECT.md` import lines and its
`Precedence:` sentence. The imports alone leave its precedence check failing.
Either way, delete the template afterwards.

## Fill PROJECT.md, then check the install

Rename `PROJECT.template.md` to `PROJECT.md`, replace every angle-bracket field with a
real value, and delete the brackets. Only what exists: the commands you actually run,
what "done" means, the surfaces that must not move, the mistakes already paid for.

```sh
node verify-ai-rules.mjs
```

`kit ok` at the end means every surface the verifier knows about is installed. It fails on
placeholders left in `PROJECT.md` on purpose. There is no advisory mode — any `FAIL` makes
the command exit 1 — so a repo whose pointer files name a different rules file, or whose CI
keeps its own shape, will not see `kit ok` without changing them. That is a decision to
record, not an error to hide: note it in `PROJECT.md`.

- **`CLAUDE.md`, `.cursor/rules/…`, `.github/copilot-instructions.md`.** Each passes only if
  it carries the `Precedence:` line and both the `AI-RULES.md` and `PROJECT.md` pointers.
  Add them only if you want the kit to be the general-rules source there: that sentence says
  *this file* wins on project facts, so pasting it into a pointer that today names
  `AGENTS.md` would claim two different winners. A repo with its own canonical rules file
  should keep pointing at it and accept the partial install.
- **CI.** A job named `verify` with an `INSTALL`/`TYPECHECK`/`TEST`/`BUILD` block is the
  kit's example, not a requirement; a repo with its own required check should keep it. The
  npm mapping line can print `ok` above those failures, so judge by the `FAIL` lines.
- **A pointer file whose frontmatter uses CRLF** is reported as `has no frontmatter` today
  although the file is valid: fix the check, not the file.

## Hand it to a chat

With the repo open in the chat, paste this and nothing else:

```
Read AGENTS.md, then AI-RULES.md and PROJECT.md. Treat AI-RULES.md as a guardrail, not a rewrite. Tell me which mode this task is: build, fix, improve, review, or decide. Then work the loop: restate, read, smallest change, prove it, report what you ran and what you did not check. Do not refactor anything I did not ask about.
```

For a defect, add the failing steps and `AI-RULES-FIX.md`. For a review, say "review
only, change nothing" and name the diff.
