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

## Automation boundaries

CI runs on pushes and PRs targeting `dev` and `main`. The tag workflow verifies the tagged commit before creating a draft release. Required status checks are configured separately in GitHub repository settings. Issue assignment, PR publication, merging and production deployment remain manual unless separately authorized.
