import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { OverviewPage } from "./OverviewPage";

it("shows only sessions with failures and links by public ID after a batch lookup", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  const sessions = Array.from({ length: 7 }, (_, i) => ({ id: `chat #${i}`, uid: `uid-${i}` }));
  const counts = sessions.map(({ uid }, i) => [
    uid,
    {
      session_id: uid,
      total_work_units: 4,
      completed_work_units: [4, 3, 3, 3, 3, 1, 2][i],
      failed_work_units: i === 6 ? 2 : i === 0 ? 0 : 1,
      pending_work_units: i === 5 ? 1 : 0,
      in_progress_work_units: i === 5 ? 1 : 0,
    },
  ]);
  server.use(
    http.post(`${root}/sessions/list`, ({ request }) => {
      const size = Number(new URL(request.url).searchParams.get("size"));
      return HttpResponse.json({
        items: sessions.slice(0, size),
        total: 7,
        page: 1,
        size,
        pages: Math.ceil(7 / size),
      });
    }),
    http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, () =>
      HttpResponse.json({
        total_work_units: 28,
        completed_work_units: 19,
        in_progress_work_units: 1,
        pending_work_units: 1,
        failed_work_units: 7,
        sessions: Object.fromEntries(counts),
      }),
    ),
  );
  render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  const records = within(await screen.findByRole("region", { name: "Error Records" }));
  const first = await records.findByRole("link", { name: "chat #6" });
  expect(first.getAttribute("href")).toBe("/workspaces/default/sessions/chat%20%236");
  expect(records.getAllByRole("link").map((a) => a.textContent)).toEqual([
    "chat #6",
    "chat #1",
    "chat #2",
    "chat #3",
    "chat #4",
  ]);
  records.getByText("Failed tasks: 2");
  fireEvent.click(records.getByRole("button", { name: "Next" }));
  expect(records.getAllByRole("link").map((a) => a.textContent)).toEqual(["chat #5"]);
  records.getByText("Failed tasks: 1");
  expect(requests.filter((r) => r.url.includes("/sessions/list"))).toHaveLength(2);
  expect(requests.filter((r) => r.url.includes("/queue/status"))).toHaveLength(1);
});

it("stops after the last session page and retries missing UIDs only on request", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  const pages: number[] = [];
  server.use(
    http.post(`${root}/sessions/list`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const size = Number(params.get("size"));
      const page = Number(params.get("page") ?? 1);
      if (size === 100) pages.push(page);
      const start = (page - 1) * size;
      const items = Array.from({ length: Math.min(size, 101 - start) }, (_, i) => ({
        id: `session-${start + i}`,
        uid: pages.length === 3 && i === 0 ? "missing" : `uid-${start + i}`,
      }));
      return HttpResponse.json({ items, total: 101, page, size, pages: Math.ceil(101 / size) });
    }),
    http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, () => {
      const counts = {
        total_work_units: 1,
        completed_work_units: 0,
        pending_work_units: 0,
        in_progress_work_units: 0,
        failed_work_units: 1,
      };
      return HttpResponse.json({ ...counts, sessions: { missing: counts } });
    }),
  );
  render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  const records = within(await screen.findByRole("region", { name: "Error Records" }));
  fireEvent.click(await records.findByText("Look up more session names"));
  await records.findByText("No matching session found.");
  records.getByText("UID · missing");
  expect(records.queryByText("Look up more session names")).toBeNull();
  expect(pages).toEqual([1, 2]);
  fireEvent.click(records.getByText("Try again"));
  await records.findByRole("link", { name: "session-0" });
  expect(pages).toEqual([1, 2, 1]);
});

it("keeps legacy counts visible without guessing a session link or failure", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  server.use(
    http.post(`${root}/sessions/list`, () =>
      HttpResponse.json({ items: [{ id: "other" }], total: 1 }),
    ),
    http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, () =>
      HttpResponse.json({
        total_work_units: 2,
        completed_work_units: 1,
        in_progress_work_units: 0,
        pending_work_units: 0,
        sessions: {
          unknown: {
            total_work_units: 2,
            completed_work_units: 1,
            in_progress_work_units: 0,
            pending_work_units: 0,
          },
        },
      }),
    ),
  );
  render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  const records = within(await screen.findByRole("region", { name: "Error Records" }));
  records.getByText("The server did not report failure counts.");
  expect(records.queryByRole("link")).toBeNull();
  expect(records.queryByText(/unknown/)).toBeNull();
});

it.each([
  [32, 29, 3, 0],
  [32, 29, undefined, 3],
  [32, 29, 1, 2],
  [12, 12, 0, 0],
  [0, 0, undefined, 0],
] as const)("shows total %i, completed %i, failed %s and unclassified %i", async (total, completed, failed, unknown) => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  server.use(
    http.post(`${root}/sessions/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, () =>
      HttpResponse.json({
        total_work_units: total,
        completed_work_units: completed,
        failed_work_units: failed,
        in_progress_work_units: 0,
        pending_work_units: 0,
      }),
    ),
  );
  render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  await screen.findByText("Completed");
  const count = (label: string) =>
    screen.queryByText(label)?.parentElement?.nextElementSibling?.textContent;
  expect(count("Failed")).toBe(failed === undefined ? undefined : String(failed));
  expect(count("Unclassified")).toBe(unknown ? String(unknown) : undefined);
  if (failed === 0) screen.getByText("No failures in the retained queue records.");
  if (failed) screen.getByText(`Failures without session details: ${failed}`);
  expect(screen.queryByText(/will not be retried/i)).toBeNull();
  const records = within(screen.getByRole("region", { name: "Error Records" }));
  const hint = records.queryByRole("button", { name: "Failed" });
  expect(Boolean(hint)).toBe(Boolean(failed));
  if (hint) {
    fireEvent.mouseEnter(hint);
    expect(records.getByRole("tooltip").textContent).toMatch(/will not be retried/i);
    fireEvent.focus(hint);
    fireEvent.click(hint);
    records.getByRole("tooltip");
    fireEvent.mouseLeave(hint);
    expect(records.queryByRole("tooltip")).toBeNull();
    fireEvent.focus(hint);
    records.getByRole("tooltip");
    fireEvent.keyDown(hint, { key: "Escape" });
    expect(records.queryByRole("tooltip")).toBeNull();
    fireEvent.click(hint);
    records.getByRole("tooltip");
    fireEvent.click(hint);
    expect(records.queryByRole("tooltip")).toBeNull();
  }
});

it("shows peer and queue totals and reuses the recent sessions page for the session count", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  server.use(
    http.post(`${root}/sessions/list`, () =>
      HttpResponse.json({ items: [{ id: "chat" }], total: 17 }),
    ),
    http.post(`${root}/peers/list`, () =>
      HttpResponse.json({ items: [{ id: "alice" }], total: 12 }),
    ),
    http.get(`${root}/queue/status`, () =>
      HttpResponse.json({
        total_work_units: 30,
        completed_work_units: 20,
        in_progress_work_units: 3,
        pending_work_units: 7,
      }),
    ),
  );
  render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  await screen.findByText("chat");
  await screen.findByText("12");
  await screen.findAllByText("30");
  screen.getByText("17");
  screen.getByText("Total Peers");
  screen.getByText("Total Work Units");
  expect(
    requests
      .filter((r) => r.url.includes("/sessions/list"))
      .map((r) => new URL(r.url).searchParams.get("size")),
  ).toEqual(["5"]);
});

it("enables refresh when an unchanged queue finishes last", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let polls = 0;
  server.use(
    http.post(`${root}/sessions/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, async () => {
      if (++polls > 1) await pending;
      return HttpResponse.json({ total_work_units: 42 });
    }),
  );
  vi.useFakeTimers();
  try {
    render(
      <MemoryRouter>
        <OverviewPage />
      </MemoryRouter>,
      { wrapper: createQueryWrapper() },
    );
    await act(() => vi.advanceTimersByTimeAsync(100));
    const refresh = screen.getByRole("button", { name: "Refresh" });
    fireEvent.click(refresh);
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(polls).toBe(2);
    expect(refresh.hasAttribute("disabled")).toBe(true);
    release();
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(refresh.hasAttribute("disabled")).toBe(false);
  } finally {
    release();
    vi.useRealTimers();
  }
});

it("refreshes both queue displays together and stops polling on unmount", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  let polls = 0;
  server.use(
    http.post(`${root}/sessions/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, () => {
      const counts = {
        total_work_units: 100 + ++polls,
        completed_work_units: 100,
        failed_work_units: polls,
        pending_work_units: 0,
        in_progress_work_units: 0,
      };
      return HttpResponse.json({ ...counts, sessions: { uid: counts } });
    }),
  );
  vi.useFakeTimers();
  try {
    const view = render(
      <MemoryRouter>
        <OverviewPage />
      </MemoryRouter>,
      { wrapper: createQueryWrapper() },
    );
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(screen.getAllByText("101")).toHaveLength(2);
    const records = within(screen.getByRole("region", { name: "Error Records" }));
    records.getByText("Failed tasks: 1");
    await act(() => vi.advanceTimersByTimeAsync(15000));
    expect(screen.getAllByText("102")).toHaveLength(2);
    records.getByText("Failed tasks: 2");
    view.unmount();
    await vi.advanceTimersByTimeAsync(30000);
    expect(polls).toBe(2);
  } finally {
    vi.useRealTimers();
  }
});

it("retries a failed peer count without refreshing the other cards", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  const peers = `${root}/peers/list`;
  server.use(
    http.post(`${root}/sessions/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, () => HttpResponse.json({ total_work_units: 42 })),
    http.post(peers, () => HttpResponse.json({ detail: "denied" }, { status: 403 })),
  );
  render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  await screen.findByText(/HTTP 403/);
  await screen.findAllByText("42");
  server.use(http.post(peers, () => HttpResponse.json({ items: [{ id: "peer" }], total: 13 })));
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("13");
  expect(requests).toHaveLength(4);
  expect(requests[3].url).toContain(peers);
});
