import type { ConclusionResponse } from "@honcho-ai/sdk";
import { renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { useConclusionList } from "./hooks";

const endpoint = `${defaultApiOrigin}/v3/workspaces/:wid/conclusions/list`;

it("lists all observers with one paginated request and no peer creation", async () => {
  const items: ConclusionResponse[] = ["alice", "bob"].map((id) => ({
    id,
    content: "test",
    level: "explicit",
    observer_id: id,
    observed_id: "carol",
    session_id: null,
    created_at: "2026-01-01T00:00:00Z",
  }));
  server.use(
    http.post(endpoint, () => HttpResponse.json({ items, total: 4, page: 2, size: 2, pages: 2 })),
  );

  const { result } = renderHook(() => useConclusionList("team one", 2, 2), {
    wrapper: createQueryWrapper(),
  });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(requests).toHaveLength(1);
  const url = new URL(requests[0].url);
  expect(url.pathname).toBe("/v3/workspaces/team%20one/conclusions/list");
  expect(Object.fromEntries(url.searchParams)).toEqual({ page: "2", size: "2" });
  expect(await requests[0].json()).toEqual({ filters: {} });
  expect(result.current.data).toMatchObject({
    total: 4,
    page: 2,
    pages: 2,
    items: [{ observerId: "alice" }, { observerId: "bob" }],
  });
});

it("keeps the list idle until a workspace is selected", () => {
  const { result } = renderHook(() => useConclusionList("", 1), { wrapper: createQueryWrapper() });
  expect(result.current.fetchStatus).toBe("idle");
  expect(requests).toHaveLength(0);
});

it("surfaces the HTTP status and server detail on failure", async () => {
  server.use(
    http.post(endpoint, () => HttpResponse.json({ detail: "unavailable" }, { status: 503 })),
  );
  const { result } = renderHook(() => useConclusionList("team", 1), {
    wrapper: createQueryWrapper(),
  });
  await waitFor(() =>
    expect(result.current.error).toMatchObject({ status: 503, message: "unavailable" }),
  );
});
