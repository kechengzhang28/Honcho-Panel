# Honcho API usage

This guide covers the v3 calls made by the panel. Check the installed
`@honcho-ai/sdk` types and the running server's `/openapi.json` for complete
schemas. See [SDK data access](ARCHITECTURE.md#sdk-data-access) for how the panel
selects SDK methods and [deployment](DEPLOYMENT.md) for addresses and proxies.

Use the [official v3 API reference](https://honcho.dev/docs/v3/api-reference/introduction)
for endpoint details and the [upstream SDK source](https://github.com/plastic-labs/honcho/tree/main/sdks/typescript)
for client behavior. Upstream `main` can differ from the version in
[package-lock.json](../package-lock.json). Run `npm ls @honcho-ai/sdk` to check the local version.
For a second view of development data, see [CLI debugging](../CONTRIBUTING.md#optional-honcho-cli).

## Request paths

[Client configuration](../src/lib/honcho.ts) supplies the base URL. Use an
HTTP or HTTPS origin in Settings in every build. Saving normalizes a trailing slash.
Paths such as `/v3`, query parameters, fragments and embedded credentials are rejected.
The client sends `GET /health` for a connection test. Saving and testing
are separate actions. The test expects successful JSON with `status: "ok"`
within five seconds. It does not verify resource permissions.

[Workspace hooks](../src/features/workspaces/hooks.ts) call
`POST /v3/workspaces/list?size=100`. The panel iterates the SDK result to read
subsequent pages and shares the list between the sidebar and home page.
The list request does not initialize a workspace.

The paths below are relative to `/v3/workspaces/{wid}`.

| UI action | Method and path | Behavior |
| --- | --- | --- |
| View queue | `GET /queue/status` | Refreshes every 15 seconds while active. The panel maps work-unit counters to camelCase. |
| Browse peers | `POST /peers/list` | Paginated by page and size. |
| View a peer | `POST /peers/list` | Filter by `id` and check the returned ID. |
| Read a card | `GET /peers/{pid}/card` | Reads the selected peer's card directly. |
| Read a representation | `POST /peers/{pid}/representation` | Defaults to including frequent items and up to 20 conclusions. |
| Chat | `POST /peers/{pid}/chat` | Defaults to low reasoning effort. Refreshes peer and queue queries on success. |
| Browse sessions | `POST /sessions/list` | Also used for recent sessions on the overview. |
| Read messages | `POST /sessions/{sid}/messages/list` | Fetches 50 messages per page with `reverse=true`. Page 1 holds the latest messages. Each page displays in chronological order. |
| Read summaries | `GET /sessions/{sid}/summaries` | Loads short and long summaries independently of message pagination. |
| Delete a session | `DELETE /sessions/{sid}` | Refreshes session queries on success. |
| Browse conclusions | `POST /conclusions/list` | Workspace-wide list with page and size in the query string. |
| Delete a conclusion | `DELETE /conclusions/{id}` | Refreshes conclusion queries on success. |

## SDK access and side effects

The panel uses the public API of `@honcho-ai/sdk` 2.11.0. Its convenience
methods can initialize missing workspaces, peers and sessions. To avoid these
writes, [the client](../src/lib/honcho.ts) binds SDK resources directly to
`client.http` and uses that transport for lists, queue status, health and
conclusion deletion. [Request tests](../src/test/sdk.test.ts) check the sequence.

Changing the active origin replaces the [SDK client and query cache](../src/lib/HonchoProvider.tsx).
Regular queries allow 3 seconds per HTTP request, including body consumption.
Summaries and representation allow 30 seconds. TanStack Query retries once with
a 10-second limit after a timeout, connection failure or HTTP 500, 502, 503 or
504. Connection failures include recognized network interruptions while reading
the response body. Malformed JSON and unrelated type errors do not retry.
Timeouts retry immediately. Other transient errors wait one second.
When a refresh still fails with a transient error, the panel keeps the cached
result visible and offers to retry affected active queries. A non-transient
error such as HTTP 403 or 404 clears the result for that query. A later
network failure cannot restore it.

Components sharing a query share one request. When the last observer leaves,
TanStack Query cancels the read, including SDK pagination and response body
consumption. Cancellation does not trigger a retry or error notice. Editing
the candidate address or leaving Settings cancels a pending health check.

Health checks (5 seconds), deletes and message sends (15 seconds), semantic
search (30 seconds) and chat (60 seconds) never retry automatically. SDK
retries are disabled. Check the server state before repeating a timed-out write.
The SDK preserves structured error messages but may return only the HTTP
status for plain text.

## Conclusions

The [conclusion hooks](../src/features/conclusions/hooks.ts) use `WorkspaceConclusions`
to list all observers. Only semantic search uses a scoped `ConclusionsView`.

The page requests 50 items at a time. For example, the first request is

```http
POST /v3/workspaces/default/conclusions/list?page=1&size=50
Content-Type: application/json

{"filters":{}}
```

The response contains `items`, `total`, `page`, `size` and `pages`.
The SDK converts items to `Conclusion` objects. The page filters text and
observed peers and sorts results within the loaded page. The
[regression test](../src/features/conclusions/hooks.test.ts) checks pagination,
multiple observers and the absence of extra requests.

## Hooks without a page action

These hooks exist for callers in the codebase. The current pages do not expose
the corresponding actions.

| Hook | Request relative to the workspace | Details |
| --- | --- | --- |
| `useConclusionSearch` | `POST /conclusions/query` | Semantic query with `query`, `top_k` and both `filters.observer_id` and `filters.observed_id`. |
| `useSendMessage` | `POST /sessions/{sid}/messages` | Invalidates messages, summaries and workspace queue on settlement, including failure. |
