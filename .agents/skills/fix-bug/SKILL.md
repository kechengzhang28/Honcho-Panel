---
name: fix-bug
description: Reproduce and repair a Honcho Panel defect in data flow or UI behavior.
---

Record the workspace, route, API mode and action that trigger the defect. Distinguish the Vite proxy from production URL resolution. For unexpected data changes, capture MSW requests including implicit SDK writes. For stale data, reproduce with the same QueryClient across the transition. Run the regression before and after the focused fix when practical.
