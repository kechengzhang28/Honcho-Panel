# Honcho API usage

[Request paths](#request-paths) · [Timeouts and retries](#timeouts-retries-and-error-handling) · [SDK details](#sdk-access-and-side-effects) · [Deployment](DEPLOYMENT.md)

## Origin validation and health check

Enter an HTTP or HTTPS origin in Settings, such as `http://localhost:8000`. Saving strips a trailing slash. Paths, query strings, fragments and embedded credentials are rejected.

**Test Connection** sends `GET /health` without saving. It expects JSON with `{"status":"ok"}` within five seconds. HTML fails even with HTTP 200. Check workspace access separately.

## Request paths

### Workspace discovery

[Workspace hooks](../src/features/workspaces/hooks.ts) call `POST /v3/workspaces/list?size=100` via the SDK iterator to fetch all pages and share the workspace list between the sidebar and home page. Listing workspaces never initializes a workspace.

### Workspace-scoped endpoints

All paths below are relative to `/v3/workspaces/{wid}`.

#### Queue

| UI action | Method and path | Behavior |
| --- | --- | --- |
| View queue status | `GET /queue/status` | Overview polls every 15 seconds while active in the foreground. Error Records groups failures by session UID, five groups per page, highest count first. Counts without session details appear separately. Missing failure counts are distinct from zero. Workspace totals can include work without a session. |

#### Peers

| UI action | Method and path | Behavior |
| --- | --- | --- |
| Browse peers | `POST /peers/list` | The Peers tab requests 20 rows per page. Overview requests one row for the total. |
| View a peer | `POST /peers/list` | Sends `{"filters":{"id":"<pid>"}}` with `page=1&size=1` and verifies the returned ID. |
| Read peer card | `GET /peers/{pid}/card` | Fetches the selected peer's card directly. |
| Read representation | `POST /peers/{pid}/representation` | The SDK sends `include_most_frequent: true` and `max_conclusions: 20` by default in this panel. |
| Chat with peer | `POST /peers/{pid}/chat` | Sends `reasoning_level` (`low`, `medium` or `high`, default `low`). Invalidates this peer's detail queries and the workspace queue on success. |

#### Scopes

| UI action | Method and path | Behavior |
|---|---|---|
| Show scopes | `POST /scopes/list` | Opt-in. Peers and scopes share the page number, with up to 20 of each per page. Search filters the loaded rows. |
| Open a scope | `GET /scopes/{name}` | Verifies the scope name before loading members. The panel route uses `scope.{name}`. |
| List members | `POST /scopes/{name}/sessions/list` | Lists 20 member session IDs per page. The panel links each ID to its session. |
| Read backfill status | `GET /scopes/{name}/status` | Missing jobs have no recorded backfill status. |

#### Sessions

| UI action | Method and path | Behavior |
| --- | --- | --- |
| Browse sessions | `POST /sessions/list` | Sessions requests 20 rows per page. Overview checks its five recent sessions first. If more sessions exist and UIDs remain unresolved, it requests 100 rows at a time, with additional pages on demand. |
| Read messages | `POST /sessions/{sid}/messages/list` | Fetches 50 messages per page with `reverse=true`. Page 1 contains the latest messages; each page renders in chronological order. |
| Read summaries | `GET /sessions/{sid}/summaries` | Loads short and long summaries independently of message pagination. |
| Delete a session | `DELETE /sessions/{sid}` | After success, cancels session list reads, removes that session's details, updates cached pages, refreshes active lists and invalidates scope queries. |

#### Conclusions

| UI action | Method and path | Behavior |
| --- | --- | --- |
| Browse conclusions | `POST /conclusions/list` | Workspace-wide list across all observers with `page` and `size` in the query string. |
| Delete a conclusion | `DELETE /conclusions/{id}` | Cancels in-flight reads, updates cached pages, and refreshes active conclusion lists. |

Batch deletion sends one request per unique ID with up to four in flight per batch. Progress includes failed requests. Only confirmed deletions reduce cached totals. Failed items remain selected while visible for manual retry.

## Timeouts, retries, and error handling

Changing the active API origin replaces both the SDK client and the TanStack Query cache in [HonchoProvider](../src/lib/HonchoProvider.tsx). Internal SDK retries are disabled (`maxRetries: 0`) so retry behavior is controlled in one place.

![Query timeout tiers, transient vs non-transient error classification, single retry behavior, and cache outcomes](images/request-resilience.svg)

### Timeout and retry policy

Each HTTP attempt has its own timeout through response body consumption. Workspace pagination and batch deletion can take longer overall because each page or item has a separate request.

| Operation | Initial timeout | Auto-retry | Notes |
| --- | --- | --- | --- |
| Standard reads (lists, details, cards, queue) | `3s` | 1x on transient error (`10s` cap) | Retries immediately on timeout; waits `1s` on other transient errors. |
| Compute reads (peer representation, session summaries) | `30s` | 1x on transient error (`10s` cap) | Same transient retry policy as standard reads. |
| Health check (`GET /health`) | `5s` | Never | Aborted if the user edits the URL or leaves Settings. |
| Delete mutations (session, conclusion) | `15s` | Never | Check server state before repeating a timed-out delete. |
| Peer chat (`POST /peers/{pid}/chat`) | `60s` | Never | Restores the user's draft message on failure for manual resend. |

### Error classification and cache behavior

- **Transient errors** — Request or body timeouts, recognized network disconnects while reading the response stream, and HTTP `500`, `502`, `503`, or `504`.
  - If a background refresh still fails after the single retry, the panel keeps the previously cached result visible and offers a manual retry action.
- **Non-transient errors** — HTTP `403`, `404`, other `4xx` responses, malformed JSON, and unrelated type errors.
  - Never auto-retried. The panel clears any previously cached value for that query so a subsequent network outage cannot resurrect denied or deleted data.
- **Error details** — The SDK preserves structured JSON error messages from Honcho, though plain-text error bodies may surface only the HTTP status code.

### Deduplication and cancellation

- Multiple components subscribed to the same query key share a single in-flight HTTP request.
- When the last observer unmounts (for example, switching peers or tabs), TanStack Query aborts the read — including SDK pagination loops and response body reads.
- Cancelled query reads do not trigger automatic retries or error notifications. Switching a peer's tabs keeps its chat mutation alive. The Settings probe has a separate abort controller.

## Conclusions pagination

[The Conclusions page](../src/features/conclusions/ConclusionsPage.tsx) requests 50 items at a time across all observers.

```http
POST /v3/workspaces/default/conclusions/list?page=1&size=50
Content-Type: application/json

{"filters":{}}
```

[The list hook](../src/features/conclusions/hooks.ts) stores `items`, `total`, `page`, `size` and `pages`. Search, observed-peer filtering and sorting run locally. See the [pagination tests](../src/features/conclusions/hooks.test.ts).

## SDK access and side effects

[The panel client](../src/lib/honcho.ts) avoids SDK methods that initialize missing resources. See [architecture](ARCHITECTURE.md#sdk-data-access) and [request tests](../src/test/sdk.test.ts).

| SDK entry point | Operations |
| --- | --- |
| `workspaces()` | Workspace discovery across pages |
| `Peer`, `Session`, `WorkspaceConclusions` bound to `client.http` | Cards, representations, chat, messages, summaries, session deletion and conclusion listing |
| `client.http` | Health and queue checks, peer lookup, peer and session lists, scopes and conclusion deletion |

### SDK upgrades

- Check `npm ls @honcho-ai/sdk` against the [lockfile](../package-lock.json) (currently 2.11.0). Compare your server's `/openapi.json` with the [v3 reference](https://honcho.dev/docs/v3/api-reference/introduction) and [upstream SDK](https://github.com/plastic-labs/honcho/tree/main/sdks/typescript). For live checks, see [CLI debugging](../CONTRIBUTING.md#optional-honcho-cli).
- Recheck the [Zod 4.6.6 override](../package.json) for [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) and the [Vite ESM alias](../vite.config.ts).
