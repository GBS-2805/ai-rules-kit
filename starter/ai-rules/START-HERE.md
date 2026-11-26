# Start here

The kit in one page: what it is, how to install it, how to hand it to another chat, and what to do when a task sprawls.

## What this is

Rules for an AI coding chat, in plain Markdown, that work in any repo and any agent. They do not make the code better; they make the agent predictable: it reads before writing, changes the smallest thing, proves it, and tells you what it did not check.

Two files are read every session:

- `AI-RULES.md` — how to work: modes, the loop, thinking, research, coding, UI, reporting.
- `PROJECT.md` — this repo's facts: commands, what "done" means, frozen surfaces, never / ask-before.

Everything else is read only when its situation comes up.

## Install, in four steps

1. Copy `AGENTS.md`, `AI-RULES.md`, `PROJECT.md` and `verify-ai-rules.mjs` to the repo root. Add the pointer your tool reads: `CLAUDE.md` for Claude Code, `.cursor/rules/ai-rules.mdc` for Cursor, `.github/copilot-instructions.md` for Copilot. The pointers coexist. Add the role files too — `AI-RULES-FIX.md` for a named defect, `AI-RULES-CODE-REVIEW.md` for a diff, `AI-RULES-UI-REVIEW.md` for a rendered screen.
2. Fill `PROJECT.md` and delete the angle brackets. Only real values: the commands that exist, the surfaces that must not move, the mistakes already paid for.
3. Run `node verify-ai-rules.mjs` from the root. It should end with `kit ok`. Until `PROJECT.md` is filled it fails on placeholders, on purpose.
4. Optional, but it is what gives the rules teeth: make the `verify` CI job a required check. `SETUP-AGENTS.md#ci-optional` has the steps.

Setup detail lives in `SETUP-AGENTS.md` (Freebuff, Codex and any `AGENTS.md` tool) and `SETUP-CLAUDE.md`.

## New project or existing one

**New.** Fill `PROJECT.md` as you go; the commands you actually run are the commands it records. Build the smallest version that works, then let the rules keep the second change small.

**Existing.** Do not restart it and do not modernise it. Merge with the instructions already there, record the checks that exist today, and fix one thing at a time. Never overwrite a project's own facts with this kit's defaults.

## Which file when

Everything not listed here is read only when its situation comes up: the role files by mode, `EVALS.md` when measuring, `SETUP-*.md` when installing.

| Situation | Read |
|---|---|
| Installing, or wiring CI | `SETUP-AGENTS.md` or `SETUP-CLAUDE.md` |
| Measuring whether the kit changes anything | `EVALS.md` |
| Checking an install | `node verify-ai-rules.mjs` |
| What changed between versions | `CHANGELOG.md`, `VERSION` |

## Hand it to another chat

Paste this, with the repo already open in that chat:

```text
Read AGENTS.md, then AI-RULES.md and PROJECT.md. Treat AI-RULES.md as a guardrail, not a rewrite. Tell me which mode this task is: build, fix, improve, review, or decide. Then work the loop: restate, read, smallest change, prove it, report what you ran and what you did not check. Do not refactor anything I did not ask about.
```

For a defect, add the failing steps and `AI-RULES-FIX.md`. For a review, say "review only, change nothing" and name the diff.

## Using this in a chat

This is the failure the kit exists to prevent: half a day on a button.

- **One task per chat.** Context carries over, and a chat that has already rewritten three files is a worse judge of the fourth.
- **Name the smallest observable failure**, not the goal. "Clicking Save does nothing and the console logs a 400", not "make saving work".
- **Give the chat the reproduction**, with route, data, viewport and mode, and ask for the mode and the check in the same message: "fix this, run the test for it, tell me what you did not check".
- **A finding on the way is a note for the next task**, not a passenger in this one.
- **For a visual change, ask for the preview** at phone width and at 1280 px. A description is not a render.
- **Keep the repo open** rather than pasting fragments, and keep secrets in the project's environment.
- **Stop a stuck chat.** If two approaches have failed, ask for the cause and the ruled-out list instead of a third attempt.

## What this is not

- Not a benchmark. The recorded evaluation was exploratory and used a web-research runner; see `EVALS.md`.
- Not an architecture. It changes how the agent works, not what the project is.
- Not a replacement for the repo's own instructions. `PROJECT.md` and the repo's `AGENTS.md` win on project facts.
