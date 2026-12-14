# Honcho Panel design system

Use this guide when designing or reviewing a screen. [Theme tokens](src/index.css), [UI primitives](src/components/ui) and [shared interactions](src/components/shared) define the shipped UI. The [design file](docs/design.fig) is a visual reference. Some frames illustrate alternatives that have not shipped.

## 1. Design principles

- Keep the console flat and easy to scan. Use slate backgrounds, white panels and subtle rules to group related data. Reserve shadows for floating menus and dialogs.
- Use indigo for primary actions, selection, focus and navigation. Pair status colors with a label or accessible description.
- Give IDs, counts and timestamps enough room. Let long values wrap or provide a way to inspect and copy them.
- Keep utility actions compact. Group row commands in a menu, ask for confirmation before deletion and show the outcome.
- Keep titles and navigation direct. Avoid decorative numbering, gradients, oversized icon tiles and repeated boxes around metadata.

## 2. Color System & Tokens

The tables show approximate contrast ratios for opaque color pairs, rounded to one decimal. Check the rendered state separately when using opacity, overlays or focus rings. These figures alone cannot establish accessibility conformance.

### Slate Surfaces & Hairlines

| Design token | CSS Variable | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `Surface/Canvas` | `--color-bg-canvas` | `#f8f9fb` | Main application viewport canvas |
| `Surface/Sidebar` | `--color-bg-secondary` | `#f3f4f6` | Persistent left navigation rail, table headers, subtle bands |
| `Surface/Card` | `--color-bg` | `#ffffff` | Primary flat content panels, tables, inputs |
| `Surface/Muted` | `--color-bg-muted` | `#f1f3f6` | Recessed technical wells, neutral badges, disabled tracks |
| `Surface/Hover` | `--color-bg-hover` | `#eceef2` | Row hover, secondary/ghost button hover |
| `Surface/Inverted` | `--color-bg-inverted` | `#0f172a` | Brand mark square, dark code callouts |
| `Border/Subtle` | `--color-border-light` | `#eef0f4` | Internal table row rules, joined KPI cell dividers |
| `Border/Default` | `--color-border` | `#e2e6ec` | Card frames, sidebar divider, inputs, tabs baseline |
| `Border/Strong` | `--color-border-strong` | `#cbd5e1` | Hovered borders, checkbox outlines, floating popover border |

### Ink & Typography Colors

| Design token | CSS Variable | Hex | Contrast on `#fff` / `#f8f9fb` / `#f3f4f6` | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `Text/Primary` | `--color-text-primary` | `#0f172a` | `17.9:1` / `16.9:1` / `16.2:1` | Headings, table primaries, KPI numbers, active labels |
| `Text/Secondary` | `--color-text-secondary` | `#475569` | `7.6:1` / `7.2:1` / `6.9:1` | Body prose, table secondary text, inactive nav items |
| `Text/Muted` | `--color-text-muted` | `#526074` | `6.4:1` / `6.1:1` / `5.8:1` | Column headers, timestamps, helper copy, metadata |
| `Text/Subtle` | `--color-text-subtle` | `#5a687c` | `5.7:1` / `5.4:1` / `5.1:1` | Placeholders, secondary icons |
| `Text/Inverted` | `--color-text-inverted` | `#ffffff` | `17.9:1` on `#0f172a` | Text on solid primary/destructive buttons and dark tooltips |

### Brand Indigo & Interactive Accent

| Design token | CSS Variable | Hex | Contrast | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `Brand/Primary` | `--color-primary` | `#4f46e5` | `6.3:1` w/ `#fff` · `5.6:1` on `#eef2ff` | Primary CTA fill, active sidebar `2px` indicator, brand mark accent, clickable mono links, scope badge text, focus outline |
| `Brand/Hover` | `--color-primary-hover` | `#4338ca` | `7.9:1` w/ `#fff` | Primary CTA button hover fill, link hover |
| `Brand/Soft` | `--color-primary-light` | `#eef2ff` | — | Selected table row tint, brand tag fill, active dropdown option fill |
| `Brand/Border` | `--color-primary-border` | `#c7d2fe` | — | Border for brand tags and selected/highlighted callouts |

### Semantic Status Colors

| Design token | CSS Variable | Hex | Contrast | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `Status/Success` | `--color-success` | `#047857` | `5.5:1` on `#fff` / `5.2:1` on `#ecfdf5` | Connected, active session, completed queue items |
| `Status/SuccessSoft` | `--color-success-soft` | `#ecfdf5` | — | Success banner fill |
| `Status/SuccessBorder` | `--color-success-border` | `#a7f3d0` | — | Success banner `1px` border |
| `Status/Warning` | `--color-warning` | `#b45309` | `5.0:1` on `#fff` / `4.8:1` on `#fffbeb` | Slow request notice, pending/backfilling warnings |
| `Status/WarningSoft` | `--color-warning-soft` | `#fffbeb` | — | Warning banner fill |
| `Status/WarningBorder` | `--color-warning-border` | `#fde68a` | — | Warning banner `1px` border |
| `Status/Destructive` | `--color-destructive` | `#c81e1e` | `5.7:1` w/ `#fff` / `5.2:1` on `#fef2f2` | Destructive button fill, failed queue counts, error alerts, delete menu items |
| `Status/DestructiveSoft` | `--color-destructive-soft` | `#fef2f2` | — | Error banner fill |
| `Status/DestructiveBorder` | `--color-destructive-border` | `#fecaca` | — | Error banner `1px` border |

---

## 3. Typography

### Font Families

- **Sans (`--font-sans`)**: `"Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif`
- **Mono (`--font-mono`)**: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

> Use `font-variant-numeric: tabular-nums` on all metric figures, pagination counters, timestamps, and queue breakdowns.

[The HTML entry point](index.html) loads Inter and JetBrains Mono from Google Fonts. If external fonts are unavailable, the CSS stacks fall back to local fonts. Check both English and Simplified Chinese for line breaks and clipping.

### Type scale

| Role | Typical size | Use |
| --- | --- | --- |
| Page title | 22px semibold | Overview, lists and Settings |
| Resource title | 20–22px semibold mono | Peer, scope and session identifiers |
| Section heading | 14–15px semibold | Queue Status, Error Records, settings panels |
| Metric | 26px semibold mono | Totals with tabular numerals |
| Body | 13–14px | Conclusions, chat and summaries |
| Controls | 13px medium | Buttons, tabs and navigation |
| Metadata | 11–13px mono | Table headings, identifiers, counts and timestamps |

## 4. Layout, spacing and geometry

[Shell](src/components/layout/Shell.tsx) fills the dynamic viewport height. The main pane scrolls independently. Use the default Tailwind spacing scale, with 20–24px between major sections and smaller gaps between related controls.

| Region | Narrow layouts | Wider layouts |
| --- | --- | --- |
| [Sidebar](src/components/layout/Sidebar.tsx) | 56px icon rail with accessible labels | 240px with visible labels from `md` |
| Main pane | 16px horizontal and 20px vertical padding | 32px horizontal and 28px vertical from `sm`, centered `max-w-6xl` content |
| [Tables](src/components/ui/table.tsx) | Below `sm`, wrap rows and visually hide the column headings | Regular table with a 36px header and horizontal overflow inside the wrapper |
| [Overview](src/features/workspaces/OverviewPage.tsx) | Two metric columns above stacked panels | Four columns from `lg`. Queue panel moves to a 380px right column from `xl` |
| [Settings](src/features/settings/SettingsPage.tsx) | Controls wrap | Centered `max-w-3xl` form |

### Corner Radius Scale

| Design token | CSS Variable | Value | Usage |
| :--- | :--- | :--- | :--- |
| `Radius/None` | `--radius-none` | `0px` | Internal table rows, joined KPI grid partitions and divider lines |
| `Radius/XS` | `--radius-xs` | `2px` | Status tags, checkboxes and progress bars |
| `Radius/SM` | `--radius-sm` | `4px` | Buttons, inputs, dropdown selects, search boxes, sidebar nav items, pagination buttons |
| `Radius/MD` | `--radius-md` | `6px` | Cards, table containers, joined KPI strip frame, popovers, dialogs, bulk action bar |

### Elevation and borders

Use `--radius-full` for dots and circular indicators. Keep badges rectangular. Use light borders for panels and tables, stronger borders for floating menus and dialogs, and `--color-primary-border` for the selection bar. Use `--shadow-popover` for floating controls and `--shadow-dialog` for modals.

## 5. Component behavior

### Navigation and headers

- The 56px sidebar header contains a 24px square mark and the desktop brand label. The workspace switcher sits below it. The active navigation item has indigo text and tint, plus a 2px indicator from `md`.
- The footer shows the workspace list connection state and Settings. Language selection lives in Settings. The indicator can differ from the last connection test.
- Detail views put a [back link](src/components/shared/BackLink.tsx) above the resource title. Keep IDs copyable. See [URL state](docs/ARCHITECTURE.md#routes-and-url-state) for deep links and pagination.

### Controls and filters

- [Buttons](src/components/ui/button.tsx) default to 34px. Small and icon buttons are 32px, large buttons are 40px and some inline actions use 28px. Use ghost buttons for refresh, copy and navigation. Use filled indigo for primary actions and filled red for destructive confirmation.
- [Search](src/components/shared/SearchBox.tsx) includes a leading icon. Escape or the clear button removes an active query and keeps input focus. Search applies to the loaded page.
- [Filter summaries](src/components/shared/FilterSummaryBar.tsx) show the visible and loaded counts with removable chips. The combined clear action appears when multiple filters are active and a clear handler is available.
- Use [dropdown menus](src/components/ui/dropdown-menu.tsx) for language, observed peer and sort order. Peer chat uses three pressed-state buttons for reasoning level.
- [Checkboxes](src/components/ui/checkbox.tsx) are 16px and support an indeterminate state. [Badges](src/components/ui/badge.tsx) use 11px mono text with a soft status tint or an explicit outline.

### Lists and bulk actions

[Peers](src/features/peers/PeerListPage.tsx) and [Sessions](src/features/sessions/SessionListPage.tsx) support row navigation. Keep links, text selection, modifier clicks, checkboxes and row menus independent. On narrow screens, preserve access to each row's controls.

| View | Browse and filter | Bulk actions |
| --- | --- | --- |
| Peers | Search IDs. **Show scopes** adds a separately paginated set of scopes at the same page number. | Copy IDs |
| Sessions | Search IDs. Rows show Active or Inactive. | Copy IDs, delete |
| [Conclusions](src/features/conclusions/ConclusionsPage.tsx) | Search content, filter by observed peer and sort by age. Observer, observed peer and optional session are links. | Copy content, delete |

The [bulk bar](src/components/shared/BulkActionBar.tsx) counts selected rows visible on the current page. Hidden selections can reappear when the user returns to the same rows. [Confirmation dialogs](src/components/shared/ConfirmDialog.tsx) provide Cancel and a destructive action. Keep selection controls disabled during deletion. Show processed and total counts. Failed rows that remain visible stay selected for retry.

### Overview and details

- **Overview** shows Total Sessions, Total Peers, Total Work Units and Queue Length. The first two link to lists. Recent Sessions and Error Records share the main column. Queue Status shows a breakdown using the counters available on the server.
- **Peer detail** has Representation, Card and Chat tabs. Underline the active tab. Keep local drafts, reasoning level and pending replies across tab changes within the same peer.
- **Scope detail** shows metadata and a single member list with backfill status. The member refresh action reloads members and status.
- **Session detail** shows summaries when available, then messages in chronological order within each page. The header refresh action reloads messages. Activity and creation time depend on cached session list data.
- **Messages** use [ChatMessage](src/components/shared/ChatMessage.tsx). Session transcripts use left-aligned white blocks with sender links when available. Peer chat aligns outgoing messages right and replies left. Use compact sender text, preserved line breaks and wrapping for long strings.
- **Settings** separates Test Connection from Save. Reset appears for changed values. Keep the language menu and About section accessible at narrow widths.

### Feedback

Use [skeletons](src/components/shared/Skeletons.tsx) while loading. Where mounted, the slow-request notice appears after four seconds. Distinguish an empty collection from a filter with no matches. [ErrorState](src/components/shared/ErrorState.tsx) provides an alert and an optional retry. A transient refresh failure can leave cached data visible with a warning.

## 6. Visual acceptance

Check the [reference screens](docs/design.fig) alongside the running application. Use synthetic data for screenshots.

1. At 390px and 1440px widths, check both languages, menu placement, long identifiers and horizontal overflow.
2. Navigate a list by keyboard, open a row menu, cancel deletion and check that focus returns to the trigger.
3. Select rows, filter the visible set and verify the count before confirming a batch in a test workspace.
4. Switch peer tabs during a pending chat. Check success and failure feedback, including draft restoration.
5. Check empty, no-match, loading, slow and failed-refresh states with representative data.
