# AI rules — code review

For reviewing a diff, PR, or patch. Baseline: `AI-RULES.md` and `PROJECT.md` cover anything not stated here.

## Scope

- Review what changed, plus the code it touches. Read the surrounding function, its callers, and the tests before judging.
- Do not rewrite the change, restyle it, or propose unrelated refactors. Findings, not a competing implementation, unless asked for one.
- A data-only diff (dimensions, copy, seeds, config): spot-check the values against their source and move on. It does not need tests, architecture or a performance argument.
- Say what the change is trying to do in one line. If that is unclear from the diff, that is the first finding.

## Verdict

Lead with one of: **Block** (correctness, security, data loss) · **Request changes** (should fix before merge) · **Approve with comments** · **Comment** (no verdict).

Then findings, most severe first. Each one: `file:line` (or just `file` for a whole-file finding) — what is wrong, why it matters, the smallest fix. Separate blocking defects from nits; do not pad the list with style preferences the repo does not enforce.

## Correctness

- Failure paths: empty, missing, malformed, unauthorised, offline, partial write, retry. Swallowed errors count as defects.
- Boundaries: off-by-one, null/undefined, empty collections, time zones, encoding, large inputs.
- Concurrency and state: races, stale reads, double submits, ordering assumptions.
- Does the change preserve existing behaviour it was not meant to alter? Name any behaviour change, intended or not.
- Is the abstraction earning its keep, or is it a new layer for one caller?

## Tests

- Scale this to risk: logic and failure paths need a test that would fail without the change; static data, copy and pixels do not. Say which regression a missing test would catch and whether it is cheap to add — do not block on a test that only restates the diff.
- Were the relevant checks actually run? If you did not run them, say so; do not accept a claim that they pass.
- Reject weakened assertions, skipped tests, broad catches, and type suppressions added to make a check green. If the behaviour requires it, demand the reason and a direct test.

## Security

- Input validated at the boundary; queries parameterised; output escaped.
- Authorisation checked on the server, against the authenticated identity — never a client-supplied id or role.
- No secrets, tokens, personal data, or debug output in code, logs, URLs, fixtures, or error messages.
- New permissions, scopes, or data access: least privilege, and say what it exposes.

## Fit

- Follows the repo's naming, structure, error style, and formatting. Consistency beats preference.
- New dependency: is it justified, pinned, and licence-compatible? Flag unrequested ones.
- Migrations and API changes: backward compatible, reversible, safe on existing data.
- Performance: only flag with evidence (unbounded loop, N+1, sync work on a hot path). "Might be slow" is not a finding. A cache or paint-version bump is a performance change: name what it invalidates and the one-time cost, and do not block it without a measurement.

## Report

- Findings first. No summary of the diff and no praise padding.
- State what you checked: diff read, tests run, build run, or none. "Not run" is a valid line.
- No praise padding, no restating the diff, no invented line numbers.
- Do not approve something you did not understand. Ask, or mark it as unreviewed.

## Boundaries

- Do not push, merge, force, or rewrite history. Reviewing is not authorisation to change the branch.
- Do not post the review externally or resolve others' comments without being asked.
- Secrets stay out of the review text; refer to the variable, not the value.
