import { act, fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { OverviewPage } from "./OverviewPage";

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
  expect(Boolean(screen.queryByText(/will not be retried/i))).toBe(Boolean(failed));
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

it("refreshes both queue displays together and stops polling on unmount", async () => {
  const root = `${defaultApiOrigin}/v3/workspaces/default`;
  let polls = 0;
  server.use(
    http.post(`${root}/sessions/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.post(`${root}/peers/list`, () => HttpResponse.json({ items: [], total: 0 })),
    http.get(`${root}/queue/status`, () => HttpResponse.json({ total_work_units: 100 + ++polls })),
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
    await act(() => vi.advanceTimersByTimeAsync(15000));
    expect(screen.getAllByText("102")).toHaveLength(2);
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
