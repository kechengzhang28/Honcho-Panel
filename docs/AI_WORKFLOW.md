# Working with an AI assistant

Describe the outcome in your own words. A route, example, constraint or existing issue link can help. The assistant should look up context already in the repository. A GitHub issue and a formal plan are optional.

> When I switch workspaces on the Sessions tab, I briefly see the previous workspace's sessions. Find the cause and suggest a fix before changing code.

For this request, trace the tab and the session query, check whether the old result can be reproduced with one QueryClient, and report the evidence and proposed fix. Wait for the developer to request implementation.

## Choose the scope

| Developer request | Relevant context | Expected result |
| --- | --- | --- |
| Explain or plan | Find the route in [App](../src/App.tsx) or [WorkspacePage](../src/features/workspaces/WorkspacePage.tsx), then inspect the feature hooks and API contract. | Explain current behavior, uncertainty and tradeoffs. Leave files unchanged. |
| Add a feature | [develop-feature](../.agents/skills/develop-feature/SKILL.md), [UI patterns](UI_PATTERNS.md), [translations](I18N.md) | Implement the requested behavior and cover its important states. |
| Fix a bug | [fix-bug](../.agents/skills/fix-bug/SKILL.md), [API client](../src/lib/honcho.ts), [query defaults](../src/main.tsx) | Reproduce the symptom where practical, address the cause and add regression coverage. |
| Add tests | [write-tests](../.agents/skills/write-tests/SKILL.md), [testing guide](TESTING.md) | Exercise realistic behavior using synthetic fixtures. Report unexpected behavior separately. |
| Review changes | [review-code](../.agents/skills/review-code/SKILL.md) | Inspect the requested diff and report findings with locations, impact and missing evidence. Leave fixes to a separate request. |
| Diagnose CI | [CI workflow](../.github/workflows/ci.yml), [package scripts](../package.json) | Identify the failing step and commit. Compare the log with a focused local check. Distinguish environment problems from code failures. |

Use the relevant guidance for the task at hand. Ask for clarification when competing interpretations would change the outcome or risk user data.

## Repository conventions

- Check the current branch and local edits before implementation. Respect the selected branch. `dev` is the integration branch. Sync from `main` only when requested.
- For API issues, distinguish the [Vite proxy](../vite.config.ts) from the production URL. Check [SDK request examples](../src/test/workspace.test.ts) for workspace initialization and [conclusion tests](../src/features/conclusions/hooks.test.ts) for reads that must avoid creating peers.
- For code changes, run focused checks while iterating and `npm run verify` before handoff. For documentation, check the affected links and commands. State any checks skipped and why.
- For UI work, provide a short manual checklist with the route, action and expected result. The developer assesses appearance and usability.
- Summarize changes and outstanding decisions. Commit, push, open a PR or publish only as requested. When preparing a PR, use the [template](../.github/pull_request_template.md).
