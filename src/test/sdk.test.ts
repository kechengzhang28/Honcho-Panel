import { useQueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { toast } from "sonner";
import { afterEach, expect, it, vi } from "vitest";
import { useConclusionSearch, useDeleteConclusion } from "@/features/conclusions/hooks";
import { usePeerCard, usePeerChat, usePeerDetail, usePeerRepr } from "@/features/peers/hooks";
import { useDeleteSession, useSessionContext } from "@/features/sessions/hooks";
import { useWorkspaceList } from "@/features/workspaces/hooks";
import { configureApiUrl, defaultApiOrigin, testConnection } from "@/lib/honcho";
import { getErrorMessage } from "@/lib/utils";
import { createQueryWrapper } from "./query";
import { requests, server } from "./setup";

const root = `${defaultApiOrigin}/v3/workspaces/team`;
const wrapper = createQueryWrapper();
afterEach(() => {
  vi.restoreAllMocks();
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
  const profile = renderHook(() => usePeerRepr("team", "alice"), { wrapper });
  await waitFor(() => expect(profile.result.current.data).toBe("profile"));
  profile.unmount();
  const { result } = renderHook(() => usePeerChat("team", "alice"), { wrapper });
  await act(async () => {
    expect(await result.current.mutateAsync({ query: "hello" })).toBe("reply");
  });
  expect(requests.map((r) => r.url)).toEqual([
    `${root}/peers/alice/representation`,
    `${root}/peers/alice/chat`,
  ]);
});

it("reads a missing session once and reports the SDK status", async () => {
  server.use(
    http.get(`${root}/sessions/missing/context`, () =>
      HttpResponse.json({ detail: "gone" }, { status: 404 }),
    ),
  );
  const { result } = renderHook(() => useSessionContext("team", "missing"), { wrapper });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(getErrorMessage(result.current.error)).toContain("404");
  expect(requests.map((r) => r.method)).toEqual(["GET"]);
});

it("queries a specific observer pair without creating either peer", async () => {
  server.use(http.post(`${root}/conclusions/query`, () => HttpResponse.json([])));
  const { result } = renderHook(() => useConclusionSearch("team"), { wrapper });
  await act(async () => {
    await result.current.mutateAsync({ query: "test", observerId: "a", observedId: "b" });
  });
  expect(requests).toHaveLength(1);
  expect(await requests[0].json()).toEqual({
    query: "test",
    top_k: 10,
    filters: { observer_id: "a", observed_id: "b" },
  });
});

it.each([
  "sessions",
  "conclusions",
])("deletes %s directly and never announces a failed deletion as success", async (resource) => {
  const success = vi.spyOn(toast, "success").mockReturnValue(1);
  const error = vi.spyOn(toast, "error").mockReturnValue(2);
  const useDelete = resource === "sessions" ? useDeleteSession : useDeleteConclusion;
  const { result } = renderHook(() => ({ remove: useDelete("team"), cache: useQueryClient() }), {
    wrapper,
  });
  const { cache } = result.current;
  cache.setQueryDefaults(["workspaces"], { gcTime: Infinity });
  const keys = [
    ["workspaces", "team", resource, { page: 1, size: 20 }],
    ["workspaces", "team", resource, { page: 2, size: 20 }],
    ["workspaces", "other", resource, { page: 1, size: 20 }],
    ["workspaces", "team", "peers", { page: 1, size: 20 }],
  ];
  for (const key of keys) cache.setQueryData(key, []);
  const invalidated = () => keys.map((key) => cache.getQueryState(key)?.isInvalidated);
  const url = `${root}/${resource}/item`;
  server.use(http.delete(url, () => HttpResponse.text("unavailable", { status: 503 })));
  await act(async () => {
    await expect(result.current.remove.mutateAsync("item")).rejects.toMatchObject({ status: 503 });
  });
  expect(success).not.toHaveBeenCalled();
  expect(invalidated()).toEqual([false, false, false, false]);
  expect(error).toHaveBeenCalledWith("HTTP 503");
  server.use(http.delete(url, () => new HttpResponse(null, { status: 204 })));
  await act(async () => {
    await result.current.remove.mutateAsync("item");
  });
  expect(success).toHaveBeenCalledOnce();
  expect(invalidated()).toEqual([true, true, false, false]);
  expect(requests.map((r) => r.method)).toEqual(["DELETE", "DELETE"]);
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
  const oldRequest = old.getQueryCache().find({ queryKey: ["workspace-list"] })?.promise;
  act(() => configureApiUrl(second));
  try {
    await waitFor(() => expect(result.current.list.data).toEqual(["new"]));
  } finally {
    release();
  }
  await expect(oldRequest).resolves.toEqual(["old"]);
  expect(result.current.cache.getQueryData(["workspace-list"])).toEqual(["new"]);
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
