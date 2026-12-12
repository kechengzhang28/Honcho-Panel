# Honcho-Panel architecture

Honcho-Panel is a React and TypeScript application that runs in the browser.
It connects to one self-hosted Honcho API at a time. The server owns memory
processing and storage. The panel has no application backend, database
connection or runtime dependency on the Honcho CLI.

## System overview

The static host serves the application files. After the page loads, the browser
sends API requests to the configured origin, directly or through a reverse proxy.
The dashed path shows a possible future integration. The current Settings page
has no Cloud credential configuration.

```mermaid
flowchart TD
    User[User] --> UI
    Host["Static host or Docker with Nginx"] -->|HTML, JS, CSS| UI
    subgraph Panel["Honcho-Panel in the browser"]
        UI[React pages and components] --> Hooks[Feature hooks]
        Hooks --> Query[TanStack Query]
        Query --> Client[Panel data access]
        Client --> SDK["Official TypeScript SDK"]
    end
    SDK -->|HTTP or HTTPS| Local[Local Honcho API]
    SDK -->|HTTP or HTTPS| Remote[Remote self-hosted Honcho API]
    SDK -.->|Planned| Cloud[Honcho Cloud]
```

[Docker Compose](../docker-compose.yml) starts only the panel. Honcho's API,
deriver, PostgreSQL and Redis run separately. Starting or stopping those
services belongs to the operator. See [deployment](DEPLOYMENT.md) for proxy
and cross-origin configuration.

## SDK data access

A page calls a feature hook. TanStack Query runs its query or mutation with the
client supplied by [HonchoProvider](../src/lib/HonchoProvider.tsx).
[The data access module](../src/lib/honcho.ts) chooses the SDK entry point.

```mermaid
flowchart TD
    Page[React page] --> Hook[Feature hook]
    Hook --> Query[TanStack Query]
    Query -->|usePanelQuery reads| Client["Panel client"]
    Query -->|useHoncho mutations| Client
    Client --> High["SDK method: workspaces()"]
    Client --> Resource["SDK resources: Peer, Session, WorkspaceConclusions"]
    Client --> HTTP["Public SDK transport: client.http"]
    High --> HTTP
    Resource --> HTTP
    Settings[Settings connection test] --> Probe[Temporary SDK client]
    Probe --> HTTP
    HTTP --> API["Honcho API"]
```

Some SDK convenience methods create a missing workspace, peer or session.
For a management UI, following a stale link must never recreate a record.
The panel binds resource objects directly to the SDK transport or uses that
transport for specific endpoints. Keep those choices in the client module.

For example, the [Conclusions page](../src/features/conclusions/ConclusionsPage.tsx)
uses [a workspace-wide list](../src/features/conclusions/hooks.ts). It loads one
page across observers without creating a peer. Text filtering is local to that
page.
See [API usage](API.md) for request paths and response handling.

## State boundaries

| What changes | What happens |
| --- | --- |
| API origin | Saving a different origin remounts the connection with a fresh SDK client and query cache in all builds. Late responses stay in the old cache. |
| Workspace | [React Router](../src/App.tsx) supplies `wid`. [Shell](../src/components/layout/Shell.tsx) remounts the outlet and [Sidebar](../src/components/layout/Sidebar.tsx) removes queries for the previous workspace. |
| Page or filter | Server request parameters belong in the query key. The URL holds browsing state. Drafts stay in component state. |
| Mutation | After a confirmed [deletion](../src/lib/deletion.ts), the panel cancels stale list reads, clears the deleted item's details and updates cached pages in the same workspace. Delete controls stay disabled while active lists refresh. |

[WorkspaceEntry](../src/features/workspaces/WorkspaceEntry.tsx) opens the last
workspace for the current API origin if it still exists, otherwise the first
available workspace. An empty list and a failed request have distinct states.
Explicit workspace links take precedence over this home page selection.

[WorkspacePage](../src/features/workspaces/WorkspacePage.tsx) selects the overview,
peers, sessions or conclusions tab from the URL. Peer and session detail pages
have their own routes. The sidebar's workspace list is shared across tabs.

[Navigation](../src/lib/navigation.ts) stores the page in `page` and the
current-page text filter in `q`. Conclusions also use `observed` and `sort`.
Session history uses `page` and peer details use `view`. Detail links record
their source in browser history so Back restores the original view. Direct
links fall back to the corresponding list. Search terms are visible in
browser history and copied URLs. The shell remembers the main panel's scroll
position for up to 50 history entries in memory. Changing API origins or
reloading the app clears those positions.

## Changing a feature

Start with the page and its sibling `hooks.ts` under [features](../src/features).
For SDK changes, check [request tests](../src/test/sdk.test.ts) for unexpected
writes and [workspace tests](../src/test/workspace.test.ts) for cache isolation.
See [Contributing](../CONTRIBUTING.md) for local setup and verification.
