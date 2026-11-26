# AI rules — fixing a defect

For a named thing that is broken: a control that does nothing, a page that throws, a check that fails, output that is wrong. Baseline: `AI-RULES.md` and `PROJECT.md` cover anything not stated here.

The failure this file exists to prevent: an hour of edits, no reproduction, and a confident "should be fixed now".

## Before you change anything

- Write the failure as one sentence: what was done, what happened, what was expected. If you cannot write it, you do not have a defect yet — ask for the missing half.
- Reproduce it. The same route or command, the same data, the same viewport and mode. A fix you cannot reproduce is a guess with a diff attached.
- If it does not reproduce, say so with the exact steps you tried, and stop. Do not fix the nearest thing that looks wrong.
- Narrow to the smallest surface that still shows it — one test, one route, one component, one command — and read that whole path before editing any of it: the handler, the state it reads, the caller, the renderer. Narrowing is most of the work.
- Check the boring layers before the interesting one: stale build, cached response, wrong environment variable, missing migration, an uninstalled dependency, the wrong branch. These cause a real share of "impossible" bugs.

## Hypotheses

- One at a time, stated out loud before you test it: "if X is the cause, then Y should be observable."
- Cheapest observation first: the error text, a log line, a computed style, the network response, the test output, `git log` on the file.
- The bug is usually where your model of the code is wrong. When a hypothesis fails, revise the model rather than adding a patch around it.

## The ladder for a control that does nothing

Check in this order and stop at the first that fails:

1. **Rendered** — is it in the DOM, visible, not covered, not `pointer-events: none`, not inside a disabled ancestor?
2. **Bound** — is the handler attached, and is it the handler you think? A stale build or a second component with the same label misleads here.
3. **Fired** — does it run? A temporary log answers this in one run.
4. **Effective** — does its result reach state, storage or the network, and does the response come back?
5. **Visible** — does the change re-render, or does it need a refresh, a cache bust or a revalidation?

## The fix

- Fix the cause the ladder found.
- Keep the reproduction: turn it into a test when the failure is logic and the test is cheap. Do not add a test that only restates a copy, spacing or colour change.
- Remove every probe, log and temporary flag before reporting. A leftover `console.log` in a fix is a defect.

## Timebox

- No reproduction after a focused pass, or two failed hypotheses: stop and report what you know, what you ruled out, and what you need. That is a result, not a failure.
- If the honest fix is larger than the report suggests (a data migration, a dependency change, a schema change), stop before doing it and say why.
- Never "try a few things" without saying which things and why.

## Verify

- Re-run the reproduction: it must now pass, with the same steps.
- Run the checks the change could break, not only the one that failed.
- Revert the fix mentally: would the test or the reproduction have caught this? If not, the fix is unproven.

## Report

Four lines, in this order:

1. **Cause** — what was actually wrong, in one sentence, with `file:line` where it lives.
2. **Fix** — what changed, and why that is the cause and not a symptom.
3. **Check** — the command or steps you ran and the result.
4. **Still unknown** — what you could not reproduce, verify or view, and the next thing you would measure.
