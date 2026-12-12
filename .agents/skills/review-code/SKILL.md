---
name: review-code
description: Review Honcho Panel changes for data isolation, SDK side effects and UI regressions.
---

Review the requested diff against its actual base, including relevant new files.
Follow the affected route through the hook and SDK. Focus on risks touched by the diff.

- For navigation or API changes, compare the same ID across workspaces and
  servers. Look for retained filters, stale cache entries and late responses.
- For reads and deletes, check the full SDK request sequence. Flag any regression
  that initializes a missing workspace, peer or session. Keep conclusion lists
  workspace-wide and free of peer writes.
- For mutations, inspect cancellation, error feedback, confirmation and which
  queries refresh on success or failure. Check page boundaries after deleting the last row.
- For UI changes, check both locales and distinguish page-local filtering from
  server search. Leave layout and usability acceptance to the developer.

Lead with confirmed findings ordered by impact. Include file, line, trigger and
observable consequence. Separate hypotheses and missing coverage from defects.
If no issues were found, state what was checked and what remains unverified.
