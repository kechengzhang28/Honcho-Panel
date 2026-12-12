import { transferableAbortController } from "node:util";
import { useQueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePeerList } from "@/features/peers/hooks";
import { useSendMessage, useSessionList } from "@/features/sessions/hooks";
import { useQueueStatus, useWorkspaceList } from "@/features/workspaces/hooks";
import { configureApiUrl } from "@/lib/honcho";
import { createQueryWrapper } from "./query";
import { requests, server } from "./setup";

const root = `${window.location.origin}/v3/workspaces`;
const paths = () => requests.map((r) => `${r.method} ${r.url.split(root)[1]}`);

beforeEach(() => {
  // Node fetch requires native signals for SDK timeouts, not jsdom signals.
  vi.stubGlobal("AbortController", transferableAbortController().constructor);
  // A fresh SDK client resets the memoized workspace initialization request.
  configureApiUrl(window.location.origin);
  server.use(http.post(root, async ({ request }) => HttpResponse.json(await request.json())));
});

afterEach(() => vi.unstubAllGlobals());

it("lists workspaces without creating one", async () => {
  server.use(
    http.post(`${root}/list`, () =>
      HttpResponse.json({
        items: [{ id: "alpha" }, { id: "beta" }],
        page: 1,
        size: 100,
        total: 2,
        pages: 1,
      }),
    ),
  );
  const { result } = renderHook(useWorkspaceList, { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.isPending).toBe(false));
  expect(result.current.error).toBeNull();
  expect(result.current.data).toEqual(["alpha", "beta"]);
  expect(paths()).toEqual(["POST /list?size=100"]);
});

it("maps queue counters from the selected workspace", async () => {
  server.use(
    http.get(`${root}/alpha/queue/status`, () =>
      HttpResponse.json({
        total_work_units: 10,
        completed_work_units: 5,
        in_progress_work_units: 2,
        pending_work_units: 3,
      }),
    ),
  );
  const { result } = renderHook(() => useQueueStatus("alpha"), { wrapper: createQueryWrapper() });
  await waitFor(() =>
    expect(result.current.data).toMatchObject({
      totalWorkUnits: 10,
      completedWorkUnits: 5,
      inProgressWorkUnits: 2,
      pendingWorkUnits: 3,
    }),
  );
  expect(paths()).toEqual(["POST ", "GET /alpha/queue/status"]);
  expect(await requests[0].json()).toMatchObject({ id: "alpha" });
});

for (const resource of ["peers", "sessions"] as const) {
  const useList = resource === "peers" ? usePeerList : useSessionList;
  it(`isolates ${resource} across pages and workspaces`, async () => {
    server.use(
      http.post(`${root}/:wid/${resource}/list`, ({ params, request }) => {
        const page = Number(new URL(request.url).searchParams.get("page"));
        return HttpResponse.json({
          items: [{ id: `${params.wid}-${page}`, is_active: true }],
          page,
          size: 1,
          total: 2,
          pages: 2,
        });
      }),
    );
    const { result, rerender } = renderHook(({ wid, page }) => useList(wid, page, 1), {
      initialProps: { wid: "alpha", page: 1 },
      wrapper: createQueryWrapper(),
    });
    await waitFor(() => expect(result.current.data?.items[0].id).toBe("alpha-1"));
    rerender({ wid: "alpha", page: 2 });
    await waitFor(() => expect(result.current.data?.items[0].id).toBe("alpha-2"));
    rerender({ wid: "beta", page: 2 });
    expect(result.current.data).toBeUndefined();
    await waitFor(() => expect(result.current.data?.items[0].id).toBe("beta-2"));
    expect(paths()).toEqual([
      "POST ",
      `POST /alpha/${resource}/list?page=1&size=1`,
      `POST /alpha/${resource}/list?page=2&size=1`,
      "POST ",
      `POST /beta/${resource}/list?page=2&size=1`,
    ]);
    expect(await requests[3].json()).toMatchObject({ id: "beta" });
  });
}

it.each([
  200, 400,
])("refreshes only affected caches after sending a message (%i)", async (status) => {
  server.use(
    http.post(`${root}/alpha/sessions`, () => HttpResponse.json({ id: "chat" })),
    http.post(`${root}/alpha/sessions/chat/messages`, () =>
      HttpResponse.json(status === 200 ? [] : { detail: "bad input" }, { status }),
    ),
  );
  const { result } = renderHook(
    () => ({ send: useSendMessage("alpha", "chat"), client: useQueryClient() }),
    { wrapper: createQueryWrapper() },
  );
  const keys = [
    ["workspaces", "alpha", "sessions", "chat", "messages", { page: 1 }],
    ["workspaces", "alpha", "sessions", "chat", "context", {}],
    ["workspaces", "alpha", "queue"],
    ["workspaces", "alpha", "sessions", "other", "messages"],
    ["workspaces", "beta", "queue"],
  ];
  const { client, send } = result.current;
  client.setQueryDefaults(["workspaces"], { gcTime: Infinity });
  for (const key of keys) client.setQueryData(key, []);
  act(() => send.mutate({ peerId: "alice", content: "hello" }));
  await waitFor(() =>
    expect(result.current.send.status).toBe(status === 200 ? "success" : "error"),
  );
  expect(paths()).toEqual(["POST ", "POST /alpha/sessions", "POST /alpha/sessions/chat/messages"]);
  expect(await requests[2].json()).toMatchObject({
    messages: [{ peer_id: "alice", content: "hello" }],
  });
  expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual([
    true,
    true,
    true,
    false,
    false,
  ]);
});
