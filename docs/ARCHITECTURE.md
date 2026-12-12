# Honcho-Panel architecture

Honcho-Panel is a browser-only React and TypeScript Single-Page Application (SPA) that connects to one self-hosted Honcho API at a time. The Honcho server owns memory processing and persistence; the panel has no application backend, database connection, or runtime dependency on the Honcho CLI.

## System overview

A static web server (or Docker container running Nginx) delivers the compiled SPA assets. Once loaded, the browser sends API requests to the configured Honcho origin — either directly over CORS or through a same-origin reverse proxy.

![Honcho-Panel system architecture showing static delivery, browser SPA layers, SDK transport binding, and the external Honcho server stack](images/architecture-overview.svg)

- [docker-compose.yml](../docker-compose.yml) starts **only** the panel container. Honcho's API, deriver worker, PostgreSQL, and Redis run separately and remain managed by the operator.
- Support for Honcho Cloud is not yet implemented — the current **Settings** page does not configure Cloud credentials.
- See the [deployment guide](DEPLOYMENT.md) for reverse-proxy and cross-origin configuration.

## SDK data access

Every feature page delegates server communication to sibling TanStack Query hooks. Reads run through `usePanelQuery`, mutations run through `useHoncho` (both provided by [HonchoProvider](../src/lib/HonchoProvider.tsx)), and [src/lib/honcho.ts](../src/lib/honcho.ts) selects the exact SDK entry point:

```mermaid
flowchart LR
    Page[React page] --> Hook[Feature hook]
    Hook --> Query[TanStack Query]
    Query -->|usePanelQuery| Client["Panel client<br/>src/lib/honcho.ts"]
    Query -->|useHoncho| Client
    Client --> High["SDK method<br/>workspaces()"]
    Client --> Resource["Bound SDK resources<br/>Peer · Session · WorkspaceConclusions"]
    Client --> HTTP["Public transport<br/>client.http"]
    High --> HTTP
    Resource --> HTTP
    Settings[Settings test] --> Probe[Temporary SDK client] --> HTTP
    HTTP --> API[Honcho v3 API]
```

> [!IMPORTANT]
> **Why reads bind directly to `client.http`**: Several convenience methods in `@honcho-ai/sdk` automatically initialize a missing workspace, peer, or session. In an inspection UI, opening a bookmark or stale link must **never** recreate deleted or nonexistent records. Keeping all SDK transport binding inside [src/lib/honcho.ts](../src/lib/honcho.ts) ensures reads and deletes stay side-effect-free.

For example, the [Conclusions page](../src/features/conclusions/ConclusionsPage.tsx) fetches a [workspace-wide paginated list](../src/features/conclusions/hooks.ts) across all observers without initializing any peer, then applies text search, observed-peer filtering, and sorting locally on the loaded page.

See [API usage](API.md) for endpoint paths, timeouts, retry policies, and response handling.

## Routes and URL state

Browsing state lives in the URL so views can be bookmarked, shared, and restored with the browser's Back button. Unsaved form drafts (such as pending chat input or Settings edits) stay in local component state.

| Route | View | Query parameters |
| --- | --- | --- |
| `/` | [WorkspaceEntry](../src/features/workspaces/WorkspaceEntry.tsx) | Redirects to the last visited workspace for the active API origin (if it still exists), otherwise the first available workspace. Explicit workspace URLs always take precedence. |
| `/settings` | [SettingsPage](../src/features/settings/SettingsPage.tsx) | None. Manages API origin, connection testing, and UI language. |
| `/workspaces/:wid` | [WorkspacePage](../src/features/workspaces/WorkspacePage.tsx) | `tab` (`overview` \| `peers` \| `sessions` \| `conclusions`), `page`, `q` (current-page search), plus `observed` and `sort` on Conclusions. |
| `/workspaces/:wid/peers/:pid` | [PeerDetailPage](../src/features/peers/PeerDetailPage.tsx) | `view` (`representation` \| `card` \| `chat`). |
| `/workspaces/:wid/sessions/:sid` | [SessionViewPage](../src/features/sessions/SessionViewPage.tsx) | `page` (message history pagination). |

Additional navigation behaviors managed by [navigation.ts](../src/lib/navigation.ts) and [Shell.tsx](../src/components/layout/Shell.tsx):

- **Back-link restoration** — Links to peer and session detail pages record the originating list URL in router history state so **Back** returns to the previous tab, page, and filters. Direct links fall back to the matching workspace list tab.
- **Scroll memory** — The shell keeps the main pane's scroll position for up to 50 history entries in memory. Reloading the app or switching API origins clears this map.
- **Empty vs. error states** — An empty workspace list, an API error, and a filter with no matches each render a distinct state.
- **URL visibility** — Because search terms live in `?q=`, they appear in browser history and copied links.

## State and cache boundaries

| Trigger | Lifecycle and cache behavior |
| --- | --- |
| **API origin changes** | Saving a different origin remounts the connection inside [HonchoProvider](../src/lib/HonchoProvider.tsx) with a brand-new SDK client and `QueryClient` in every build. Late responses from the previous server remain isolated in the discarded cache. |
| **Workspace changes** | [React Router](../src/App.tsx) updates `:wid`, [Shell](../src/components/layout/Shell.tsx) remounts the workspace outlet, and [Sidebar](../src/components/layout/Sidebar.tsx) removes cached queries belonging to the previous workspace while sharing the top-level workspace list across tabs. |
| **Page or filter changes** | All server request parameters (`wid`, `page`, `size`, options) are part of the TanStack Query key. Local-only filters (`q`, `observed`, `sort`) filter the loaded page without issuing new requests. |
| **Confirmed deletion** | [deletion.ts](../src/lib/deletion.ts) cancels in-flight list reads, clears the deleted item's detail queries, optimistically updates cached pages in the same workspace, and revalidates active lists. Delete controls remain disabled while active list refreshes complete. |

## Changing a feature

1. Start with the page component and its sibling `hooks.ts` under [src/features](../src/features).
2. Keep all SDK HTTP calls inside [src/lib/honcho.ts](../src/lib/honcho.ts) and verify that reads and deletes cannot initialize missing resources.
3. For SDK or cache changes, check [sdk.test.ts](../src/test/sdk.test.ts) (request sequences, timeouts, cancellation) and [workspace.test.ts](../src/test/workspace.test.ts) (workspace and origin cache isolation).
4. See [CONTRIBUTING.md](../CONTRIBUTING.md) for local setup and verification commands.
