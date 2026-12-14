import { isCancelledError, useQueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { delay, HttpResponse, http } from "msw";
import { toast } from "sonner";
import { afterEach, expect, it, vi } from "vitest";
import { useDeleteConclusion } from "@/features/conclusions/hooks";
import { usePeerCard, usePeerChat, usePeerDetail, usePeerRepr } from "@/features/peers/hooks";
import { useDeleteSession, useSessionList, useSessionSummaries } from "@/features/sessions/hooks";
import { useWorkspaceList } from "@/features/workspaces/hooks";
import { useBatchDeleteResources } from "@/lib/deletion";
import { HonchoProvider } from "@/lib/HonchoProvider";
import { configureApiUrl, createPanelClient, defaultApiOrigin, testConnection } from "@/lib/honcho";
import { keys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/utils";
import { createQueryWrapper } from "./query";
import { requests, server } from "./setup";

const root = `${defaultApiOrigin}/v3/workspaces/team`;
const wrapper = createQueryWrapper();
afterEach(() => {
  vi.restoreAllMocks();
});

it("aborts a stalled peer list body even after headers arrive", async () => {
  // Model the browser propagating abort to an already-open response stream.
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementationOnce(async (_, init) => {
    return new Response(
      new ReadableStream({
        start(controller) {
          init?.signal?.addEventListener("abort", () => controller.error(init.signal?.reason));
        },
      }),
    );
  });
  vi.useFakeTimers();
  try {
    const pending = createPanelClient(defaultApiOrigin).peers("team", 1, 20);
    const failure = expect(pending).rejects.toMatchObject({ name: "TimeoutError" });
    await vi.advanceTimersByTimeAsync(3000);
    await failure;
    expect(fetch).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

it("preserves an HTTP denial when its error body stalls", async () => {
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementationOnce(
    async (_, init) =>
      new Response(
        new ReadableStream({
          start(controller) {
            init?.signal?.addEventListener("abort", () => controller.error(init.signal?.reason));
          },
        }),
        { status: 403 },
      ),
  );
  vi.useFakeTimers();
  try {
    const { result } = renderHook(() => usePeerDetail("team", "alice"), {
      wrapper: HonchoProvider,
    });
    await act(() => vi.advanceTimersByTimeAsync(3100));
    expect(result.current.error).toMatchObject({ status: 403 });
    expect(fetch).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

it("does not replay a timed-out delete under the production retry policy", async () => {
  server.use(
    http.delete(`${root}/sessions/item`, async ({ request }) => {
      await new Promise((resolve) => request.signal.addEventListener("abort", resolve));
      return HttpResponse.error();
    }),
  );
  vi.useFakeTimers();
  try {
    const { result } = renderHook(() => useDeleteSession("team"), { wrapper: HonchoProvider });
    act(() => result.current.mutate("item"));
    await act(() => vi.advanceTimersByTimeAsync(20000));
    expect(result.current.error).toMatchObject({ name: "TimeoutError" });
    expect(requests.map((r) => r.method)).toEqual(["DELETE"]);
  } finally {
    vi.useRealTimers();
  }
});

it("cancels only the abandoned lookup when switching peers", async () => {
  let previous: AbortSignal | undefined;
  server.use(
    http.post(`${root}/peers/list`, async ({ request }) => {
      const { filters } = (await request.json()) as { filters: { id: string } };
      if (filters.id === "alice") {
        previous = request.signal;
        await new Promise((resolve) => request.signal.addEventListener("abort", resolve));
        return HttpResponse.error();
      }
      return HttpResponse.json({ items: [{ id: filters.id }] });
    }),
  );
  vi.useFakeTimers();
  try {
    const { result, rerender } = renderHook((id) => usePeerDetail("team", id), {
      initialProps: "alice",
      wrapper: createQueryWrapper(),
    });
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(result.current.isLoading).toBe(true);
    rerender("bob");
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(result.current.data?.id).toBe("bob");
    expect(previous?.aborted).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(10000));
    expect(result.current.data?.id).toBe("bob");
    expect(result.current.error).toBeNull();
    expect(requests).toHaveLength(2);
  } finally {
    vi.useRealTimers();
  }
});

it("reads the selected peer and card without get-or-create", async () => {
  server.use(
    http.post(`${root}/peers/list`, () =>
      HttpResponse.json({ items: [{ id: "alice", created_at: "2026-01-01" }] }),
    ),
    http.get(`${root}/peers/alice/card`, () => HttpResponse.json({ peer_card: ["hello"] })),
  );
  const { result } = renderHook(
    () => ({ detail: usePeerDetail("team", "alice"), card: usePeerCard("team", "alice") }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.card.data).toEqual(["hello"]));
  await waitFor(() => expect(result.current.detail.data?.createdAt).toBe("2026-01-01"));
  expect(requests).toHaveLength(2);
  const lookup = requests.find((r) => r.method === "POST");
  expect(await lookup?.json()).toEqual({ filters: { id: "alice" } });
});

it("never displays a different peer when the lookup returns an unrelated row", async () => {
  server.use(http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [{ id: "bob" }] })));
  const { result } = renderHook(() => usePeerDetail("team", "alice"), { wrapper });
  await waitFor(() => expect(result.current.data).toBeNull());
  expect(requests).toHaveLength(1);
});

it("loads a representation and chats without initializing the peer", async () => {
  server.use(
    http.post(`${root}/peers/alice/representation`, () =>
      HttpResponse.json({ representation: "profile" }),
    ),
    http.post(`${root}/peers/alice/chat`, () => HttpResponse.json({ content: "reply" })),
  );
  const { result, rerender } = renderHook(
    (peerId: string) => ({
      cache: useQueryClient(),
      profile: usePeerRepr("team", peerId),
      chat: usePeerChat("team", "alice"),
    }),
    { wrapper: createQueryWrapper(), initialProps: "" },
  );
  const { cache } = result.current;
  cache.setQueryDefaults(keys.workspaces, { gcTime: Infinity });
  rerender("alice");
  await waitFor(() => expect(result.current.profile.data).toBe("profile"));
  const profile = keys.peers.representation("team", "alice");
  rerender("");
  const affected = [keys.peers.card("team", "alice"), keys.queue("team")];
  const unaffected = [
    keys.peers.list("team", 1, 20),
    keys.peers.card("team", "bob"),
    keys.peers.card("other", "alice"),
    keys.queue("other"),
  ];
  for (const key of [...affected, ...unaffected]) cache.setQueryData(key, "cached");
  await act(async () => {
    expect(await result.current.chat.mutateAsync({ query: "hello" })).toBe("reply");
  });
  for (const key of [profile, ...affected])
    expect(cache.getQueryState(key)?.isInvalidated).toBe(true);
  for (const key of unaffected) expect(cache.getQueryState(key)?.isInvalidated).toBe(false);
  expect(requests.map((r) => r.url)).toEqual([
    `${root}/peers/alice/representation`,
    `${root}/peers/alice/chat`,
  ]);
});

it("reads a missing session once and reports the SDK status", async () => {
  server.use(
    http.get(`${root}/sessions/missing/summaries`, () =>
      HttpResponse.json({ detail: "gone" }, { status: 404 }),
    ),
  );
  const { result } = renderHook(() => useSessionSummaries("team", "missing"), { wrapper });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(getErrorMessage(result.current.error)).toContain("404");
  expect(requests.map((r) => r.method)).toEqual(["GET"]);
});

it.each([
  "sessions",
  "conclusions",
] as const)("deletes %s directly and never announces a failed deletion as success", async (resource) => {
  const success = vi.spyOn(toast, "success").mockReturnValue(1);
  const error = vi.spyOn(toast, "error").mockReturnValue(2);
  const useDelete = resource === "sessions" ? useDeleteSession : useDeleteConclusion;
  const { result } = renderHook(() => ({ remove: useDelete("team"), cache: useQueryClient() }), {
    wrapper,
  });
  const { cache } = result.current;
  cache.setQueryDefaults(keys.workspaces, { gcTime: Infinity });
  const listKeys = [
    keys[resource].list("team", 1, 20),
    keys[resource].list("team", 2, 20),
    keys[resource].list("other", 1, 20),
    keys.peers.list("team", 1, 20),
  ];
  for (const key of listKeys)
    cache.setQueryData(key, { items: [{ id: "item" }], total: 1, size: 20, pages: 1 });
  const messages = keys.sessions.messages("team", "item", 1, 50);
  const summaries = keys.sessions.summaries("team", "item");
  const other = keys.sessions.summaries("team", "other");
  const scope = keys.scopes.sessions("team", "demo", 1, 20);
  const otherScope = keys.scopes.sessions("other", "demo", 1, 20);
  for (const key of [messages, summaries, other, scope, otherScope])
    cache.setQueryData(key, "original");
  const invalidated = () => listKeys.map((key) => cache.getQueryState(key)?.isInvalidated);
  const url = `${root}/${resource}/item`;
  server.use(http.delete(url, () => HttpResponse.text("unavailable", { status: 503 })));
  await act(async () => {
    await expect(result.current.remove.mutateAsync("item")).rejects.toMatchObject({ status: 503 });
  });
  expect(success).not.toHaveBeenCalled();
  expect(invalidated()).toEqual([false, false, false, false]);
  expect(cache.getQueryData(messages)).toBe("original");
  expect(error).toHaveBeenCalledWith("HTTP 503");
  server.use(http.delete(url, () => new HttpResponse(null, { status: 204 })));
  await act(async () => {
    await result.current.remove.mutateAsync("item");
  });
  expect(success).toHaveBeenCalledOnce();
  expect(invalidated()).toEqual([true, true, false, false]);
  expect(cache.getQueryData(listKeys[0])).toMatchObject({ items: [], total: 0, pages: 0 });
  expect(cache.getQueryData(listKeys[2])).toMatchObject({ items: [{ id: "item" }], total: 1 });
  for (const key of [messages, summaries]) {
    expect(cache.getQueryData(key)).toBe(resource === "sessions" ? undefined : "original");
  }
  expect(cache.getQueryData(other)).toBe("original");
  expect(cache.getQueryState(other)?.isInvalidated).toBe(false);
  expect(cache.getQueryState(scope)?.isInvalidated).toBe(resource === "sessions");
  expect(cache.getQueryState(otherScope)?.isInvalidated).toBe(false);
  expect(requests.map((r) => r.method)).toEqual(["DELETE", "DELETE"]);
});

it.each([
  "sessions",
  "conclusions",
] as const)("keeps cached %s totals consistent after a partial batch deletion", async (resource) => {
  const { result } = renderHook(
    () => ({
      remove: useBatchDeleteResources("team", resource),
      cache: useQueryClient(),
    }),
    { wrapper: createQueryWrapper() },
  );
  const { cache } = result.current;
  cache.setQueryDefaults(keys.workspaces, { gcTime: Infinity });
  const key = (page: number, size = 20, wid = "team") => keys[resource].list(wid, page, size);
  const rows = Array.from({ length: 22 }, (_, i) => ({ id: String(i) }));
  for (const [page, size, wid] of [
    [1, 20, "team"],
    [2, 20, "team"],
    [1, 5, "team"],
    [1, 20, "other"],
  ] as const) {
    cache.setQueryData(key(page, size, wid), {
      items: rows.slice((page - 1) * size, page * size),
      total: 22,
      size,
      pages: Math.ceil(22 / size),
    });
  }
  server.use(
    http.delete(
      `${root}/${resource}/:id`,
      ({ params }) => new HttpResponse(null, { status: params.id === "19" ? 403 : 204 }),
    ),
  );
  await act(async () => {
    await result.current.remove.mutateAsync(["19", "20", "21", "21"]);
  });
  expect(requests.map((r) => r.method)).toEqual(["DELETE", "DELETE", "DELETE"]);
  expect(cache.getQueryData(key(1))).toMatchObject({
    total: 20,
    pages: 1,
    items: rows.slice(0, 20),
  });
  expect(cache.getQueryData(key(2))).toMatchObject({ total: 20, pages: 1, items: [] });
  expect(cache.getQueryData(key(1, 5))).toMatchObject({ total: 20, pages: 4 });
  expect(cache.getQueryData(key(1, 20, "other"))).toMatchObject({ total: 22, pages: 2 });
});

it.each([
  "sessions",
  "conclusions",
] as const)("limits a %s batch to four concurrent deletes and continues after errors", async (resource) => {
  let active = 0;
  let peak = 0;
  const ids = Array.from({ length: 11 }, (_, i) => String(i));
  server.use(
    http.delete(`${root}/${resource}/:id`, async ({ params }) => {
      peak = Math.max(peak, ++active);
      await delay(params.id === "0" ? 30 : 10);
      active--;
      return new HttpResponse(null, { status: params.id === "2" ? 403 : 204 });
    }),
  );
  const { result } = renderHook(() => useBatchDeleteResources("team", resource), {
    wrapper: createQueryWrapper(),
  });
  await act(async () => {
    expect(await result.current.mutateAsync([...ids, "0"])).toEqual({
      deleted: ids.filter((id) => id !== "2"),
      failed: ["2"],
    });
  });
  expect(peak).toBe(4);
  expect(requests.map((r) => r.method)).toEqual(ids.map(() => "DELETE"));
});

it("keeps the corrected overview count if refresh fails after batch deletion", async () => {
  const items = Array.from({ length: 5 }, (_, i) => ({ id: String(i) }));
  server.use(
    http.post(`${root}/sessions/list`, () =>
      HttpResponse.json({ items, page: 1, size: 5, total: 7, pages: 2 }),
    ),
    http.delete(`${root}/sessions/:id`, () => new HttpResponse(null, { status: 204 })),
  );
  const { result } = renderHook(
    () => ({
      recent: useSessionList("team", 1, 5),
      remove: useBatchDeleteResources("team", "sessions"),
    }),
    { wrapper: createQueryWrapper() },
  );
  await waitFor(() => expect(result.current.recent.data?.total).toBe(7));
  server.use(
    http.post(`${root}/sessions/list`, () => HttpResponse.text("offline", { status: 503 })),
  );
  await act(async () => {
    await result.current.remove.mutateAsync(["5", "6"]);
  });
  await waitFor(() => expect(result.current.recent.isRefetchError).toBe(true));
  expect(result.current.recent.data).toMatchObject({ items, total: 5, pages: 1 });
  expect(requests.map((r) => r.method)).toEqual(["POST", "DELETE", "DELETE", "POST"]);
});

it("ignores a late pre-delete read and updates the overview without touching the queue", async () => {
  const { result } = renderHook(
    () => ({ remove: useDeleteSession("team"), cache: useQueryClient() }),
    { wrapper: createQueryWrapper() },
  );
  const { cache } = result.current;
  cache.setQueryDefaults(keys.workspaces, { gcTime: Infinity });
  const key = keys.sessions.list("team", 1, 5);
  const queue = keys.queue("team");
  const page = { items: [{ id: "gone" }, { id: "keep" }], total: 6, size: 5, pages: 2 };
  cache.setQueryData(key, page);
  cache.setQueryData(queue, { pendingWorkUnits: 1 });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const old = cache.prefetchQuery({
    queryKey: key,
    staleTime: 0,
    queryFn: async () => {
      await pending;
      return page;
    },
  });
  expect(cache.getQueryState(key)?.fetchStatus).toBe("fetching");
  server.use(http.delete(`${root}/sessions/gone`, () => new HttpResponse(null, { status: 204 })));
  await act(async () => {
    await result.current.remove.mutateAsync("gone");
    release();
    await old;
  });
  expect(cache.getQueryData(key)).toMatchObject({ items: [{ id: "keep" }], total: 5, pages: 1 });
  expect(cache.getQueryState(queue)?.isInvalidated).toBe(false);
});

it("isolates the same query across servers, including late responses", async () => {
  const first = "https://a.example.test";
  const second = "https://b.example.test";
  configureApiUrl(first);
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const response = (id: string) =>
    HttpResponse.json({ items: [{ id }], total: 1, page: 1, size: 100, pages: 1 });
  server.use(
    http.post(`${first}/v3/workspaces/list`, async () => {
      await pending;
      return response("old");
    }),
    http.post(`${second}/v3/workspaces/list`, () => response("new")),
  );
  const { result } = renderHook(() => ({ cache: useQueryClient(), list: useWorkspaceList() }), {
    wrapper,
  });
  await waitFor(() => expect(requests).toHaveLength(1));
  const old = result.current.cache;
  const oldRequest = old.getQueryCache().find({ queryKey: keys.workspaceList })?.promise;
  act(() => configureApiUrl(second));
  try {
    await waitFor(() => expect(result.current.list.data).toEqual(["new"]));
  } finally {
    release();
  }
  expect(isCancelledError(await oldRequest?.catch((error) => error))).toBe(true);
  expect(requests[0].signal.aborted).toBe(true);
  expect(old.getQueryData(keys.workspaceList)).toBeUndefined();
  expect(result.current.cache.getQueryData(keys.workspaceList)).toEqual(["new"]);
  expect(result.current.cache).not.toBe(old);
  expect(requests.map((r) => new URL(r.url).origin)).toEqual([first, second]);
});

it("checks the candidate server without accepting the SPA fallback or changing the saved URL", async () => {
  const url = "https://candidate.example.test";
  server.use(http.get(`${url}/health`, () => HttpResponse.html("<html></html>")));
  expect(await testConnection(url)).toBe(false);
  server.use(http.get(`${url}/health`, () => HttpResponse.json({ status: "ok" })));
  expect(await testConnection(url)).toBe(true);
  expect(localStorage.getItem("honcho_api_url")).toBeNull();
});
