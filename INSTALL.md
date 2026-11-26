# Install this kit into a project

Paste this into a coding chat that has your project open:

> Clone https://github.com/GBS-2805/ai-rules-kit to /tmp/ai-rules-kit, run
> `node /tmp/ai-rules-kit/install.mjs .`, then fill `PROJECT.md` from this repo's real
> code — commands, what "done" means, frozen surfaces, the mistakes already paid for —
> until `node verify-ai-rules.mjs` prints `kit ok`. Change no other file.

The installer writes `AI-RULES.md`, `PROJECT.md`, `AGENTS.md` (appended when one exists,
never replaced), `verify-ai-rules.mjs`, and any role files this checkout carries. It
detects the package manager and the scripts that exist and fills the `Commands:` line;
every other placeholder stays, so the verifier fails until the agent has read the project.
Nothing outside the kit's own files is touched.

## After `kit ok`

- Add the pointer for your tool if the installer did not: `--claude`, `--cursor`,
  `--copilot`.
- The one rule enforced as code is `check-no-weakening.mjs`, shipped with kit 0.3.0 and
  later: it fails a diff that skips, focuses, deletes or suppresses a check, or replaces
  the test script with one that cannot fail. Run it with `node check-no-weakening.mjs
  --base main`, or as a CI step with `BASE_REF` set to the pull request's base commit.

## What this does and does not do

The published studies agree: a repository context file makes an agent faster and more
consistent — fewer tokens, less time — not more correct. Most of the effect comes from
facts (commands, entry points, gotchas), not from general behaviour prose. Keep
`PROJECT.md` short and true, and put anything that must hold every time in a hook, test
or CI check instead of a sentence.
