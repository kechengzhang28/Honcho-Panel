import { renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { usePeerList } from "@/features/peers/hooks";
import { useSessionList } from "@/features/sessions/hooks";
import { useQueueStatus, useWorkspaceList } from "@/features/workspaces/hooks";
import { defaultApiOrigin } from "@/lib/honcho";

import { createQueryWrapper } from "./query";
import { requests, server } from "./setup";

const root = `${defaultApiOrigin}/v3/workspaces`;
const paths = () => requests.map((r) => `${r.method} ${r.url.split(root)[1]}`);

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

it("follows SDK pagination beyond the first 100 workspaces", async () => {
  server.use(
    http.post(`${root}/list`, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page") ?? 1);
      const items =
        page === 1
          ? Array.from({ length: 100 }, (_, i) => ({ id: `team-${i}` }))
          : [{ id: "team-100" }];
      return HttpResponse.json({ items, page, size: 100, total: 101, pages: 2 });
    }),
  );
  const { result } = renderHook(useWorkspaceList, { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.data).toHaveLength(101));
  expect(result.current.data?.[100]).toBe("team-100");
  expect(requests).toHaveLength(2);
});

it("maps queue counters from the selected workspace", async () => {
  server.use(
    http.get(`${root}/alpha/queue/status`, () =>
      HttpResponse.json({
        total_work_units: 11,
        failed_work_units: 1,
        completed_work_units: 5,
        in_progress_work_units: 2,
        pending_work_units: 3,
      }),
    ),
  );
  const { result } = renderHook(() => useQueueStatus("alpha"), { wrapper: createQueryWrapper() });
  await waitFor(() =>
    expect(result.current.data).toMatchObject({
      totalWorkUnits: 11,
      failedWorkUnits: 1,
      completedWorkUnits: 5,
      inProgressWorkUnits: 2,
      pendingWorkUnits: 3,
    }),
  );
  expect(paths()).toEqual(["GET /alpha/queue/status"]);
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
      `POST /alpha/${resource}/list?page=1&size=1`,
      `POST /alpha/${resource}/list?page=2&size=1`,
      `POST /beta/${resource}/list?page=2&size=1`,
    ]);
  });
}
