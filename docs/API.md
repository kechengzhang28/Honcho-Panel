# Honcho API usage

This guide covers the v3 calls made by the panel. Check the installed
`@honcho-ai/sdk` types and the running server's `/openapi.json` for complete
schemas. For addresses and proxies see [deployment](DEPLOYMENT.md).

Use the [official v3 API reference](https://honcho.dev/docs/v3/api-reference/introduction)
for endpoint details and the [upstream SDK source](https://github.com/plastic-labs/honcho/tree/main/sdks/typescript)
for client behavior. Upstream `main` can differ from the version in
[package-lock.json](../package-lock.json). Run `npm ls @honcho-ai/sdk` to check the local version.
For a second view of development data, see [CLI debugging](../CONTRIBUTING.md#optional-honcho-cli).

## Request paths

[Client configuration](../src/lib/honcho.ts) supplies the base URL. Use an
absolute origin without a trailing slash or `/v3` in production Settings.
The client sends `GET /health` for a connection test. Saving and testing
are separate actions. A successful test checks the HTTP status only.

[Workspace hooks](../src/features/workspaces/hooks.ts) call
`POST /v3/workspaces/list?size=100`. The SDK maps workspace objects to IDs
for the sidebar. This list request does not initialize a workspace.

The paths below are relative to `/v3/workspaces/{wid}`.

| UI action | Method and path | Behavior |
| --- | --- | --- |
| View queue | `GET /queue/status` | Refreshes every 15 seconds while active. SDK converts work-unit counters to camelCase. |
| Browse peers | `POST /peers/list` | Paginated by page and size. |
| View a peer | `POST /peers` | Looks up or creates the peer by ID. |
| Read a card | `GET /peers/{pid}/card` | Uses the peer returned by the SDK. |
| Read a representation | `POST /peers/{pid}/representation` | Defaults to including frequent items and up to 20 conclusions. |
| Chat | `POST /peers/{pid}/chat` | Defaults to low reasoning effort. Refreshes peer and queue queries on success. |
| Browse sessions | `POST /sessions/list` | Also used for recent sessions on the overview. |
| Open a session | `GET /sessions/{sid}/context` | The timeline reads messages from the returned context. |
| Delete a session | `DELETE /sessions/{sid}` | Refreshes session queries on success. |
| Browse conclusions | `POST /conclusions/list` | Workspace-wide list with page and size in the query string. |
| Delete a conclusion | `DELETE /conclusions/{id}` | Refreshes conclusion queries on success. |

## SDK side effects

The SDK initializes a workspace with `POST /v3/workspaces` on the first
workspace-scoped operation for a client. Changing workspace rebuilds the client.
Include this request in [mocked SDK tests](../src/test/workspace.test.ts).

[Peer hooks](../src/features/peers/hooks.ts) call `honcho.peer(id)` before
reading cards or representations and before chatting. [Session hooks](../src/features/sessions/hooks.ts)
call `honcho.session(id)` before reading context or deleting a session.
The latter sends `POST /sessions` with an ID. Both SDK lookups use get-or-create
semantics, so a missing ID can cause a write. Verify the full request sequence
when implementing read-only behavior.

## Conclusions

The [conclusion hooks](../src/features/conclusions/hooks.ts) use direct HTTP.
The SDK's scoped list requires an observer pair. A hard-coded observer can
hide valid results and initializing that peer can create an unwanted record.

The page requests 50 items at a time. For example, the first request is

```http
POST /v3/workspaces/default/conclusions/list?page=1&size=50
Content-Type: application/json

{"filters":{}}
```

The response contains `items`, `total`, `page`, `size` and `pages`.
Convert items with `Conclusion.fromApiResponse`. The page filters text and
observed peers and sorts results within the loaded page. The
[regression test](../src/features/conclusions/hooks.test.ts) checks pagination,
multiple observers and the absence of extra requests.

## Hooks without a page action

These hooks exist for callers in the codebase. The current pages do not expose
the corresponding actions.

| Hook | Request relative to the workspace | Details |
| --- | --- | --- |
| `useConclusionSearch` | `POST /conclusions/query` | Semantic query with `query`, `top_k` and both `filters.observer_id` and `filters.observed_id`. |
| `useMessageList` | `POST /sessions/{sid}/messages/list` | Paginated in reverse order. |
| `useSendMessage` | `POST /sessions/{sid}/messages` | Invalidates messages, context and workspace queue on settlement, including failure. |
