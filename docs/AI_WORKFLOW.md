# From task to review

1. Start with a user request or a [task form](../.github/ISSUE_TEMPLATE). Extract the expected outcome, affected routes, exclusions and evidence needed. Clarify decisions that affect data or public behavior.
2. Inspect the current branch, working tree and relevant docs. Use `dev` for integration. When syncing from `main`, fetch first and merge into `dev` to preserve both histories. For separate tasks, use a task branch based on `dev` unless the user selects a branch.
3. Select the relevant repository skill below. Keep the diff focused on one outcome. A failing regression test is useful evidence for a bug.
4. Run the focused tests and `npm run verify`. For UI changes, exercise the affected route manually with synthetic data. Record checks that could not run.
5. Review the diff against the task. Include evidence per criterion, unresolved risks and rollback notes in the [PR template](../.github/pull_request_template.md). When authorized, open a draft against `dev`. Review the integrated changes before promoting `dev` to `main`.

| Task | Guide |
| --- | --- |
| Feature | [develop-feature](../.agents/skills/develop-feature/SKILL.md) |
| Regression | [fix-bug](../.agents/skills/fix-bug/SKILL.md) |
| Test coverage | [write-tests](../.agents/skills/write-tests/SKILL.md) |
| Review | [review-code](../.agents/skills/review-code/SKILL.md) |

## Local Codex commands

Use Node 24 and run `npm ci` once. Install and sign in to the Codex CLI and GitHub CLI
(`gh`) for live tasks. The runner uses the current repository and the CLI's default
authentication with `--ignore-user-config`. Each model call starts a separate ephemeral
session and can consume account usage. Tests use simulated commands.

| Command | Input and result |
| --- | --- |
| `npm run ai -- plan 42` | Read open issue 42 and print a JSON plan with acceptance criteria, affected files, tests, questions and manual checks. |
| `npm run ai -- develop 42` | Replan the issue, stop on open questions, implement a ready plan, verify, repair failures and review. |
| `npm run ai -- review` | Independently inspect staged, unstaged and new files against HEAD without editing. |
| `npm run ai -- repair 123456` | Check a GitHub Actions run ID, reproduce verification locally, repair and review. |

Replace the sample numbers with an issue number or run ID. Read the issue before
starting development. Only run write commands in a trusted checkout with a clean
`dev` branch. Keep it dedicated to one task until the command exits. The plan is
recomputed when development starts. Use the read-only commands for exploratory work.

The repair command accepts a failed `CI` run for HEAD with a failed `Run npm run verify`
step. It uses run metadata and local verification output. Compare the local failure
with the original CI log when diagnosing platform differences. An installation failure
or a passing local run stops the process. Repairs use up to three attempts, each
followed by another `npm run verify`. A fresh read-only reviewer receives the original
task and inspects the resulting files. Findings require human disposition.

The runner checks Git-visible changes after writes and stops on staged files,
branch or commit changes, or paths outside `src/` and `docs/`. These are post-write
checks. They do not roll changes back or restrict filesystem access to those paths.
Verification runs repository code locally. Use reviewed inputs and keep credentials
and production data out of fixtures and logs. On interruption, inspect `git status`,
`git diff HEAD` and any untracked files before continuing.

For UI changes, include the route, actions, expected result and outstanding manual
checks in the PR. A human reviews layout and usability. No automated visual approval
is inferred from passing tests.

## Automation boundaries

CI runs on pushes and PRs targeting `dev` and `main`. The tag workflow verifies the tagged commit before creating a draft release. Required status checks are configured separately in GitHub repository settings. Issue assignment, PR publication, merging and production deployment remain manual unless separately authorized.
