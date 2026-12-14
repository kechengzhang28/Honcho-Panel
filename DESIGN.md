# Honcho Panel Design System (`DESIGN.md`)

This document is the canonical visual and interaction specification for **Honcho Panel**.
It defines a restrained, flat, high-clarity developer console built around Honcho Panel's **Indigo & Slate identity** (`#4f46e5` + cool slate neutrals) and grounded in proven product-dashboard benchmarks rather than marketing-site ornaments.

All visual updates in `docs/design.fig` and frontend updates under `src/` must conform to this guide.

---

## 1. Design Direction & Principles

### Product Console Benchmarks

| Reference | Adopted Qualities | How Honcho Panel Applies Them |
| :--- | :--- | :--- |
| **Stripe Dashboard** | Classic Slate + Indigo palette, strict typographic hierarchy, `tabular-nums` alignment, clean status tags. | Core Indigo (`#4f46e5`) + Slate (`#f8f9fb` / `#f3f4f6` / `#0f172a`) system, joined metric strips, Error Records table, detail metadata bars. |
| **Linear** | Minimal `1px` hairline structure, zero visual noise, crisp row density, calm selection & bulk workflows. | Hairline tables, clean search/filter bar, unified `···` row overflow menu, light flat bulk-action bar. |
| **Vercel / Supabase Studio** | Flat `1px`-bordered panels (`shadow: none`), clean section forms, utilitarian left rail with zero clutter. | Workspace Overview queue panel, Settings partitioned forms with explicit Save/Reset footer, unnumbered sidebar navigation, scalable Language dropdown `<select>`. |
| **Langfuse** | High readability for AI sessions, entities, and extracted memories. | Session View transcript stream, Peer Detail (Representation / Card / Dialectic Chat), copyable monospace IDs. |
| **shadcn/ui (New York)** | Sharp `4px–6px` controls on Tailwind + Radix UI primitives. | Flat buttons, inputs, dropdown selects, checkboxes, popovers, and confirmation dialogs. |

### Five Non-Negotiable Rules

1. **Restrained Indigo Budget**: Over 90% of any viewport stays cool slate neutral (`#f8f9fb`, `#f3f4f6`, `#ffffff`, `#0f172a`). Indigo (`#4f46e5` / `#eef2ff`) is reserved for primary CTA buttons, the active sidebar `2px` bar, selected row tints, active tags (`SCOPE`, `DIALECTIC`), and clickable monospace links—never heavy background washes or decorative gradients.
2. **True Flat Elevation**: Static surfaces (cards, joined KPI strips, tables, inputs, selects, buttons, sidebar) have **zero drop shadows**. Hierarchy comes strictly from `1px` hairlines (`#e2e6ec` / `#eef0f4`) and neutral surface stepping (`#f3f4f6` → `#f8f9fb` → `#ffffff`).
3. **Sharp Technical Geometry**: Maximum corner radius is `6px` (panels, tables, dialogs). Interactive controls use `4px`; status tags, checkboxes, and keycaps use `2px`; internal grid rules use `0px`. Status badges are rectangular—never `rounded-full` pills.
4. **Functional Typography Only (No Marketing Ornaments)**: Use `Inter` for UI labels and prose, and `JetBrains Mono` (`tabular-nums`) strictly for real technical values (IDs, counts, timestamps, status tags, endpoints, column headers). **Never** add decorative marketing eyebrows (`[ 01 · WORKSPACE ]`) or numbered prefixes (`01 ·`, `02 ·`) to navigation, page titles, KPIs, or form headers.
5. **Clarity & Extensibility**: Keep global chrome minimal (no language switcher in the sidebar footer; manage locale exclusively in **Settings** via a dropdown `<select>`). Collapse per-row actions into a single `···` menu, surface multi-selection in a light Indigo bulk bar (`#eef2ff` + `1px #c7d2fe`), and always distinguish empty data, filtered zero-matches, loading, and request errors.

---

## 2. Color System & Tokens

All text/surface pairings meet or exceed **WCAG 2.1 AA** (`>= 4.5:1` for normal text, `>= 3.0:1` for large text and UI graphics).

### Slate Surfaces & Hairlines

| OpenPencil Token | CSS Variable | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `Surface/Canvas` | `--color-bg-canvas` | `#f8f9fb` | Main application viewport canvas |
| `Surface/Sidebar` | `--color-bg-secondary` | `#f3f4f6` | Persistent left navigation rail, table headers, subtle bands |
| `Surface/Card` | `--color-bg` | `#ffffff` | Primary flat content panels, tables, inputs, active sidebar item |
| `Surface/Muted` | `--color-bg-muted` | `#f1f3f6` | Recessed technical wells, neutral badges, disabled tracks |
| `Surface/Hover` | `--color-bg-hover` | `#eceef2` | Row hover, secondary/ghost button hover |
| `Surface/Inverted` | `--color-bg-inverted` | `#0f172a` | Brand mark square, dark code callouts |
| `Border/Subtle` | `--color-border-light` | `#eef0f4` | Internal table row rules, joined KPI cell dividers |
| `Border/Default` | `--color-border` | `#e2e6ec` | Card frames, sidebar divider, inputs, tabs baseline |
| `Border/Strong` | `--color-border-strong` | `#cbd5e1` | Hovered borders, checkbox outlines, floating popover border |

### Ink & Typography Colors

| OpenPencil Token | CSS Variable | Hex | Contrast on `#fff` / `#f8f9fb` / `#f3f4f6` | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `Text/Primary` | `--color-text-primary` | `#0f172a` | `17.9:1` / `17.0:1` / `16.2:1` | Headings, table primaries, KPI numbers, active labels |
| `Text/Secondary` | `--color-text-secondary` | `#475569` | `7.6:1` / `7.2:1` / `6.9:1` | Body prose, table secondary text, inactive nav items |
| `Text/Muted` | `--color-text-muted` | `#526074` | `6.3:1` / `6.0:1` / `5.7:1` | Column headers, timestamps, helper copy, metadata |
| `Text/Subtle` | `--color-text-subtle` | `#5a687c` | `5.6:1` / `5.3:1` / `5.1:1` | Placeholders, disabled button labels, breadcrumb separators |
| `Text/Inverted` | `--color-text-inverted` | `#ffffff` | `17.9:1` on `#0f172a` | Text on solid primary/destructive buttons and dark brand mark |

### Brand Indigo & Interactive Accent

| OpenPencil Token | CSS Variable | Hex | Contrast | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `Brand/Primary` | `--color-primary` | `#4f46e5` | `6.3:1` w/ `#fff` · `5.6:1` on `#eef2ff` | Primary CTA fill, active sidebar `2px` indicator, brand mark accent, clickable mono links, scope/dialectic tag text, focus outline |
| `Brand/Hover` | `--color-primary-hover` | `#4338ca` | `8.0:1` w/ `#fff` | Primary CTA button hover fill, link hover |
| `Brand/Soft` | `--color-primary-light` | `#eef2ff` | — | Selected table row tint, brand tag fill, active dropdown option fill |
| `Brand/Border` | `--color-primary-border` | `#c7d2fe` | — | Border for brand tags and selected/highlighted callouts |

### Semantic Status Colors

| OpenPencil Token | CSS Variable | Hex | Contrast | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `Status/Success` | `--color-success` | `#047857` | `5.5:1` on `#fff` / `5.2:1` on `#ecfdf5` | Connected, active session, completed queue items |
| `Status/SuccessSoft` | `--color-success-soft` | `#ecfdf5` | — | Success tag/banner fill |
| `Status/SuccessBorder` | `--color-success-border` | `#a7f3d0` | — | Success tag/banner `1px` border |
| `Status/Warning` | `--color-warning` | `#b45309` | `5.0:1` on `#fff` / `4.8:1` on `#fffbeb` | Slow request notice, pending/backfilling warnings |
| `Status/WarningSoft` | `--color-warning-soft` | `#fffbeb` | — | Warning tag/banner fill |
| `Status/WarningBorder` | `--color-warning-border` | `#fde68a` | — | Warning tag/banner `1px` border |
| `Status/Destructive` | `--color-destructive` | `#c81e1e` | `5.6:1` w/ `#fff` / `5.1:1` on `#fef2f2` | Destructive button fill, failed queue counts, error alerts, delete menu items |
| `Status/DestructiveSoft` | `--color-destructive-soft` | `#fef2f2` | — | Error banner/tag fill |
| `Status/DestructiveBorder` | `--color-destructive-border` | `#fecaca` | — | Error banner/tag `1px` border |

---

## 3. Typography

### Font Families

- **Sans (`--font-sans`)**: `"Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif`
- **Mono (`--font-mono`)**: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

> Use `font-variant-numeric: tabular-nums` on all metric figures, pagination counters, timestamps, and queue breakdowns.

### Type Scale

| Role | Font | Size / Line Height | Weight | Tracking | Example |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Page Title** | `Inter` | `22px / 28px` | `600` | `-0.02em` | `Workspace Overview`, `Peers`, `Settings` |
| **Section Heading** | `Inter` | `15px / 22px` | `600` | `-0.01em` | `Deriver Queue Status`, `Error Records` |
| **KPI Numeral** | `JetBrains Mono` | `26px / 32px` | `600` | `-0.03em` | `1,284`, `98.4%`, `101` |
| **Body / Prose** | `Inter` | `14px / 22px` | `400` | `0` | Conclusions, dialectic chat, representation paragraphs |
| **UI Control / Row** | `Inter` | `13px / 18px` | `500` | `0` | Buttons, nav items, tabs, table titles, dropdown options |
| **Metadata / Helper** | `Inter` | `12px / 18px` | `400` | `0` | Page subtitles, field hints, secondary descriptions |
| **Mono Identifier** | `JetBrains Mono` | `12px / 18px` | `500` | `0` | `ws_production_01`, `peer_alice_9f2a`, `sess_019a...` |
| **Micro Label / Header** | `JetBrains Mono` | `11px / 16px` | `500` | `+0.06em` | `PEERS`, `CREATED`, `STATUS`, `ACTIVE`, `SCOPE` |

### Multi-Language Rules

- Language switching lives exclusively inside **Settings** via a dropdown `<select>` control so new locales can be added without crowding the sidebar chrome.
- Avoid forcing `uppercase` transforms on localized non-Latin UI strings; keep `uppercase` on monospace technical keys/codes and allow flexible padding (`px-3` / `px-3.5`) on controls so translated labels never clip.

---

## 4. Layout, Spacing & Geometry

### Application Shell Grid (`1440×900` Desktop Baseline)

- **Sidebar Rail**: Fixed `240px` width, `#f3f4f6` background, `1px solid #e2e6ec` right border. Collapses into a slide-over drawer below `md` (`768px`).
- **Main Canvas**: Fluid remaining width (`1200px` at `1440px`), `#f8f9fb` background. Content container uses `max-width: 1120px` (or `1040px` for prose-heavy detail views) with `28px 32px` padding.
- **Spacing Scale**: Strict `4px` base unit (`4, 8, 12, 16, 20, 24, 32`). Section spacing is `24px`; panel internal padding is `16px–20px`; inline control gaps are `8px`.

### Corner Radius Scale

| OpenPencil Token | CSS Variable | Value | Usage |
| :--- | :--- | :--- | :--- |
| `Radius/None` | `--radius-none` | `0px` | Internal table rows, joined KPI grid partitions, divider lines, sidebar active accent bar |
| `Radius/XS` | `--radius-xs` | `2px` | Status tags, checkboxes, keyboard keycaps, progress bar segments |
| `Radius/SM` | `--radius-sm` | `4px` | Buttons, inputs, dropdown selects, search boxes, sidebar nav items, pagination buttons |
| `Radius/MD` | `--radius-md` | `6px` | Cards, table containers, joined KPI strip frame, popovers, dialogs, bulk action bar |

### Elevation & Border Policy

| Surface Type | Border | Shadow |
| :--- | :--- | :--- |
| Static cards, KPI strip, tables, inputs, selects, secondary buttons, bulk action bar | `1px solid #e2e6ec` (or `#c7d2fe` on bulk bar) | `none` |
| Primary CTA buttons | `none` | `none` |
| Floating dropdowns, select popovers, row action menus (`···`), tooltips | `1px solid #cbd5e1` | `0 4px 12px rgba(15, 23, 42, 0.08)` |
| Modal confirmation dialogs | `1px solid #cbd5e1` | `0 12px 32px rgba(15, 23, 42, 0.14)` |

---

## 5. Component Specifications

### 5.1 Sidebar Navigation
- **Brand Header (`56px` height, `1px solid #e2e6ec` bottom border)**:
  - `22×22` `#0f172a` square (`Radius/SM` `3px`) containing a crisp `#4f46e5` geometric mark (`6×6` square).
  - `HONCHO` (`JetBrains Mono`, `13px`, `600`, `#0f172a`) + `PANEL` (`JetBrains Mono`, `10px`, `500`, `#526074`).
- **Workspace Switcher**:
  - Flat `#ffffff` trigger (`34px` height, `1px solid #e2e6ec`, `Radius/SM`), showing a `#4f46e5` status dot, active workspace ID in `JetBrains Mono 12px`, and a muted chevron.
- **Navigation List**:
  - Four clean workspace tabs (`Overview`, `Peers`, `Sessions`, `Conclusions`) with **no numeric prefixes** (optional `16px` monochrome Lucide icons in implementation).
  - **Active item**: `#ffffff` background, `1px solid #e2e6ec` border, `Radius/SM`, plus an inset `2px` `#4f46e5` left indicator bar and `#0f172a` `500` label.
  - **Inactive item**: Transparent background, `#475569` text, `#eceef2` hover fill.
- **Footer Utility Rail (`1px solid #e2e6ec` top border — NO language toggle)**:
  - Connection status row: `6px` circle dot (`#047857` online / `#c81e1e` error) + truncated API host in `JetBrains Mono 11px`.
  - Full-width `Settings` navigation link (`34px` height, shares the same flat active state with `2px` `#4f46e5` bar when active).

### 5.2 Page Headers & Breadcrumbs
- **Top-level pages** (`Overview`, `Peers`, `Sessions`, `Conclusions`, `Settings`): Render the page title (`Inter 22px 600`) directly at the top with an optional inline count/status tag and concise `13px` subtitle—**no decorative eyebrow above the title**.
- **Detail pages** (`Peer Detail`, `Scope Detail`, `Session View`): Render a functional breadcrumb (`ws_production_01 / peers / peer_alice_9f2a` in `JetBrains Mono 11px–12px`) directly above the resource title.

### 5.3 Buttons (Ghost-First Restraint)
All buttons are `32px` (compact/toolbar) or `34px` (default) tall, `Radius/SM` (`4px`), `Inter 13px` `500`, strictly `shadow: none`.
**Default to borderless `Ghost` buttons for all secondary/utility actions** (`Copy ID`, `Copy`, `Refresh`, `Show scopes`, `Select all`, `Clear`, `Previous/Next`, `Older/Newer/Latest`, `Reset`, `Test Connection`, `Open Workspace`, header `Delete`) so the interface avoids cluttered "box-inside-box" noise. Reserve explicit borders/fills strictly for **Primary CTAs**, **destructive confirmation buttons**, **text inputs**, and **select dropdowns**.
- **Primary**: `#4f46e5` fill, `#ffffff` text, hover `#4338ca`.
- **Ghost (Default Secondary/Utility)**: Transparent fill, no border, `#475569` text, hover `#eceef2` + `#0f172a` text.
- **Outline (Rare)**: `#ffffff` fill, `1px solid #e2e6ec` border, `#0f172a` text—only when a standalone action needs extra boundary in an empty state.
- **Destructive**: `#c81e1e` fill, `#ffffff` text (confirmation dialog CTA), or borderless ghost `#c81e1e` text + `#fef2f2` hover (toolbar/bulk trigger).

### 5.4 Inputs, Dropdown Selects & Filter Controls
- **Text / Search Input**: `34px`–`36px` height, `#ffffff` fill, `1px solid #e2e6ec`, `Radius/SM`. Focus uses `1px solid #4f46e5` border (plus `:focus-visible` ring). Includes inline monospace `/` hint or clear `×` button when populated.
- **Dropdown Select (`<select>` / Radix Select)**: `34px`–`36px` height, `#ffffff` fill, `1px solid #e2e6ec`, `Radius/SM`, displaying current option label + right-aligned `▾` chevron. Used for **Language selection in Settings**, Reasoning level in Dialectic Chat, and Observer/Observed filters on Conclusions. Popover list uses `#ffffff`, `1px solid #cbd5e1`, `Radius/MD`, and `#eef2ff` / `#4f46e5` active-option highlight.
- **Checkbox**: `16×16`, `Radius/XS` (`2px`), `1px solid #cbd5e1` unchecked (`#ffffff` fill); checked/indeterminate uses `#4f46e5` fill with `#ffffff` checkmark/dash.
- **Filter Summary Bar**: Single flat horizontal strip (`#f3f4f6`, `1px solid #e2e6ec`, `Radius/SM`) showing active filter chips (`2px` radius `#ffffff` bordered tags with `×`) and a `Clear all` `#4f46e5` link.

### 5.5 Badges & Inline Metadata
- **Status Badges**: Rectangular (`Radius/XS` `2px`), `20px` height, `px-1.5`, `JetBrains Mono 11px` `500`, **soft tint fill with no hard `1px` border** (`border-0`). **Never `rounded-full`.**
  - **Neutral**: `#f1f3f6` fill, `#475569` text (`PEER`, `ENDED`).
  - **Brand / Accent**: `#eef2ff` fill, `#4f46e5` text (`SCOPE`, `DIALECTIC`).
  - **Success**: `#ecfdf5` fill, `#047857` text (`ACTIVE`, `CONNECTED`, `BACKFILL COMPLETE`).
  - **Warning**: `#fffbeb` fill, `#b45309` text (`PENDING`, `BACKFILLING`).
  - **Destructive**: `#fef2f2` fill, `#c81e1e` text (`FAILED`).
- **Inline Metadata (`Conclusions`, `ChatMessage`, `ErrorRecords`)**: Render repeated metadata links (`observer · observed · session`), chat sender labels, and failure counts as clean typographic `JetBrains Mono` text separated by `·`—never wrap every metadata field in a bordered box.

### 5.6 Joined KPI Metric Strip
- Rendered as a single `#ffffff` container (`1px solid #e2e6ec`, `Radius/MD`) divided internally by `1px solid #eef0f4` vertical rules into equal columns (no outer gaps, no floating card shadows).
- Interactive cells hover to `#f8f9fb` and highlight the top-right `->` mono arrow in `#4f46e5`.
- Cell anatomy:
  - Top row: Plain metric label (`PEERS`, `SESSIONS`, `CONCLUSIONS`, `WORK QUEUE` in `JetBrains Mono 11px`, `#526074`) + `->` cue.
  - Main figure: `26px` `JetBrains Mono 600` (`#0f172a`, `tabular-nums`).
  - Bottom meta: `12px` `Inter` (`#526074`) concise descriptor.

### 5.7 Hairline Tables, `···` Row Overflow Menu & Light Bulk Action Bar
- **Table Shell**: `#ffffff` container, `1px solid #e2e6ec`, `Radius/MD`, `overflow: hidden`.
- **Table Header**: `#f3f4f6` fill, `36px` height, `1px solid #e2e6ec` bottom border, `JetBrains Mono 10px–11px` uppercase `#526074`.
- **Table Rows**: `48px`–`50px` min-height, `1px solid #eef0f4` bottom border. Hover `#f8f9fb`. Selected row uses `#eef2ff` subtle indigo tint. Clicking a navigable row opens its detail view; checkbox and `···` button stop propagation.
- **Unified Row Actions (`···`)**: Collapses all per-item actions (`Open`, `Copy ID`, `Delete`) into a single `28×28` `···` button at the far right, opening a `190px` flat `#ffffff` popover (`1px solid #cbd5e1`, `Radius/MD`) with a `1px solid #eef0f4` divider above destructive items (`#c81e1e`).
- **Light Flat Bulk Action Bar**: Appears above the table when `>= 1` rows are selected. Stays cohesive with the all-light theme using `#eef2ff` fill + `1px solid #c7d2fe` border (`Radius/MD`, `44px` height), a `#4f46e5` count tag (`2 SELECTED` in `JetBrains Mono`), `#475569` / `#0f172a` `Select all on page` & `Clear` actions, and a `#c81e1e` destructive bulk button (`Delete selected`).

### 5.8 Detail Tabs & Message Transcripts
- **Detail Tabs**: Horizontal row sitting on a full-width `1px solid #e2e6ec` baseline. Active tab uses `#0f172a` `600` text and a `2px solid #4f46e5` bottom border flush with the baseline.
- **Message Transcripts (`Session View` & `Peer Detail — Chat`)**: Distinguish roles via compact top-row rectangular role tags (`#eef2ff` / `#4f46e5` for AI/assistant, `#f1f3f6` / `#0f172a` for user/peer), subtle background stepping (`#ffffff` vs `#f8f9fb`), and `1px solid #eef0f4` horizontal dividers. **Do not use full-height left vertical accent bars beside messages**, as long AI outputs stretch them into distracting vertical stripes and waste horizontal reading width.

### 5.9 Feedback, Loading & Error States
- **Skeletons**: Flat `#eceef2` blocks (`Radius/XS`). Multi-row tables render a single shared `SlowRequestNotice` (`#fffbeb` fill, `1px solid #fde68a`, `#b45309` text) rather than per-row timers.
- **Empty vs. No-Match vs. Error**:
  - *Empty resource*: Flat `#ffffff` `1px solid #e2e6ec` panel with concise empty heading (`0 results`), clear explanation, and optional primary action.
  - *No filter matches*: Explicit filter-mismatch message + `Clear filter` secondary button.
  - *Error state*: `#fef2f2` surface, `1px solid #fecaca`, `#c81e1e` diagnostic text + `Retry` secondary button.

---

## 6. Canonical Screens in `docs/design.fig`

`docs/design.fig` contains two pages synchronized with this specification:

1. **`Design System`**:
   - **Foundations**: Indigo & Slate color tokens, Typography scale (`Inter` + `JetBrains Mono`), Core flat primitives (Buttons, Rectangular tags, Search input, Dropdown Select, Checkbox, Underline tabs, Joined KPI strip).
   - **Patterns & States**: Light Indigo Bulk Action Bar, Unified `···` Row Overflow Menu, Filter Summary Bar, Destructive Confirm Dialog, Feedback banners.
2. **`App Screens`** (`1440×900` desktop frames, clean unnumbered sidebar without footer language toggle):
   - `Workspace Overview` — Joined 4-cell KPI strip, Deriver Queue Status bar + breakdown, Error Records panel
   - `Peers List` — Search + `Show scopes` checkbox, light bulk bar, hairline table with `PEER`/`SCOPE` tags and open `···` menu
   - `Sessions List` — Search + Active/All/Ended segmented filter, FilterSummaryBar, hairline table with `ACTIVE`/`ENDED` tags
   - `Conclusions` — Search + Observer/Observed dropdowns, light bulk bar, hairline-divided conclusion list
   - `Peer Detail — Representation` — Breadcrumb, Indigo underline tabs, query bar, structured representation panel
   - `Peer Detail — Card` — Hairline-divided peer card facts panel
   - `Peer Detail — Chat` — Clean dialectic transcript with role tags, `reasoningLevel` dropdown, multiline composer + Indigo `Send ->` CTA
   - `Scope Detail` — Scope KPI strip, Scope Members backfill table with Refresh control, Scoped Sessions table
   - `Session View` — Session metadata strip, transcript stream with `Latest` button, Copy ID, and header Delete action
   - `Settings` — API origin configuration, live diagnostic card, dirty-state Save/Reset bar, and **Display Language dropdown selector (`English (en)` / `简体中文 (zh-CN)` / extensible locales)**

---

## 7. Implementation Reference (`src/index.css`)

```css
@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --color-primary: #4f46e5;
  --color-primary-hover: #4338ca;
  --color-primary-light: #eef2ff;
  --color-primary-border: #c7d2fe;

  --color-bg: #ffffff;
  --color-bg-canvas: #f8f9fb;
  --color-bg-secondary: #f3f4f6;
  --color-bg-muted: #f1f3f6;
  --color-bg-hover: #eceef2;
  --color-bg-inverted: #0f172a;

  --color-text-primary: #0f172a;
  --color-text-secondary: #475569;
  --color-text-muted: #526074;
  --color-text-subtle: #5a687c;
  --color-text-inverted: #ffffff;

  --color-border: #e2e6ec;
  --color-border-light: #eef0f4;
  --color-border-strong: #cbd5e1;

  --color-destructive: #c81e1e;
  --color-destructive-soft: #fef2f2;
  --color-destructive-border: #fecaca;
  --color-success: #047857;
  --color-success-soft: #ecfdf5;
  --color-success-border: #a7f3d0;
  --color-warning: #b45309;
  --color-warning-soft: #fffbeb;
  --color-warning-border: #fde68a;

  --radius-none: 0px;
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 6px;

  --shadow-none: none;
  --shadow-popover: 0 4px 12px rgba(15, 23, 42, 0.08);
  --shadow-dialog: 0 12px 32px rgba(15, 23, 42, 0.14);
}
```

### Visual Anti-Patterns (Strictly Forbidden)
- **No boxed micro-chrome ("box-inside-box" clutter)**: Do not wrap utility actions (`Copy ID`, `Refresh`, `Show scopes`, `Select all`, pagination, toolbar filters) or repeated inline metadata (`observer`, `observed`, `session`, chat senders) in `border + background` boxes. Use borderless ghost buttons and clean typography instead.
- **No jarring dark chrome inside the light theme**: Keep bulk action bars and toolbars in cohesive light surfaces (`#eef2ff` / `#ffffff` with `1px` borders) rather than heavy dark bars.
- **No full-height vertical accent bars on messages**: Do not render vertical colored stripes along the left edge of chat or session transcript messages; use compact top role tags and subtle horizontal surface separation instead.
- **No marketing-page eyebrows or decorative numbers**: Do not add `[ 01 · ... ]` eyebrows above page titles or `01 ·` / `02 ·` prefixes to navigation items, KPI labels, or section headers.
- **No sidebar language toggle**: Never place a language switcher in the sidebar footer; manage locale exclusively via the Settings dropdown `<select>`.
- **No decorative shadows**: Cards, KPI cells, inputs, selects, and buttons must never carry `shadow-sm` or `shadow-md`.
- **No pill badges or bubbly containers**: Do not use `rounded-full` on status tags/tabs or `rounded-xl`/`rounded-2xl` on panels.
- **No decorative icon tiles**: Avoid large pastel-filled rounded squares behind icons; render crisp `14px–16px` monochrome/indigo stroke icons inline.
