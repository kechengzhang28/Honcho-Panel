import { act, fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it, vi } from "vitest";
import { PeerDetailPage } from "@/features/peers/PeerDetailPage";
import { SessionViewPage } from "@/features/sessions/SessionViewPage";
import { WorkspacePage } from "@/features/workspaces/WorkspacePage";
import "@/i18n";
import { HonchoProvider } from "@/lib/HonchoProvider";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "./query";
import { requests, server } from "./setup";

const api = `${defaultApiOrigin}/v3/workspaces/team`;
const workspace = "/workspaces/team";

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: "/workspaces/:wid", element: <WorkspacePage /> },
      { path: "/workspaces/:wid/sessions/:sid", element: <SessionViewPage /> },
      { path: "/workspaces/:wid/peers/:pid", element: <PeerDetailPage /> },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />, { wrapper: createQueryWrapper() });
  return router;
}

function peerHandlers() {
  server.use(
    http.post(`${api}/peers/list`, () => HttpResponse.json({ items: [{ id: "alice" }] })),
    http.post(`${api}/peers/alice/representation`, () =>
      HttpResponse.json({ representation: "Profile" }),
    ),
    http.get(`${api}/peers/alice/card`, () => HttpResponse.json({ peer_card: ["Reader"] })),
  );
}

function scopeHandlers() {
  const scope = { id: "machine", metadata: { source: "test" }, created_at: "2026-01-01T00:00:00Z" };
  server.use(
    http.post(`${api}/scopes/list`, () =>
      HttpResponse.json({ items: [scope], pages: 1, total: 1 }),
    ),
    http.get(`${api}/scopes/machine`, () => HttpResponse.json(scope)),
    http.get(`${api}/scopes/machine/status`, () =>
      HttpResponse.json({
        backfill_status: {
          trip: { state: "completed", docs_copied: 2, updated_at: scope.created_at },
        },
      }),
    ),
    http.post(`${api}/scopes/machine/sessions/list`, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      return HttpResponse.json({
        items: [{ id: page === 1 ? "trip" : "later" }],
        total: 21,
        pages: 2,
        page,
        size: 20,
      });
    }),
  );
}

it("loads scopes only on demand and restores the searched peer list after member pagination", async () => {
  peerHandlers();
  scopeHandlers();
  const router = open(`${workspace}?tab=peers`);
  await screen.findByRole("link", { name: "alice" });
  expect(requests).toHaveLength(1);
  screen.getByRole("checkbox", { name: "Show scopes" });
  expect(screen.queryByRole("button", { name: "Show scopes" })).toBeNull();
  fireEvent.click(screen.getByText("Show scopes"));
  await screen.findByText("machine");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "mach" } });
  expect(screen.queryByText("alice")).toBeNull();
  const previous = router.state.location.search;
  fireEvent.click(screen.getByText("machine"));
  await screen.findByText(/Documents copied: 2/);
  screen.getByText(/"source": "test"/);
  expect(screen.getByRole("link", { name: "trip" }).getAttribute("href")).toBe(
    `${workspace}/sessions/trip`,
  );
  expect(screen.queryByRole("tab")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText("later");
  screen.getByText("No backfill record");
  expect(router.state.location.search).toBe("?page=2");
  expect(
    requests
      .map((r) => `${r.method} ${new URL(r.url).pathname.slice(new URL(api).pathname.length)}`)
      .sort(),
  ).toEqual([
    "GET /scopes/machine",
    "GET /scopes/machine/status",
    "POST /peers/list",
    "POST /scopes/list",
    "POST /scopes/machine/sessions/list",
    "POST /scopes/machine/sessions/list",
  ]);
  fireEvent.click(screen.getByRole("link", { name: "Back to Peers" }));
  await screen.findByText("machine");
  expect(router.state.location.search).toBe(previous);
  screen.getByDisplayValue("mach");
  fireEvent.click(screen.getByRole("checkbox", { name: "Show scopes" }));
  expect(screen.queryByText("machine")).toBeNull();
});

it("keeps later scope pages available after the last peer page", async () => {
  server.use(
    http.post(`${api}/peers/list`, () => HttpResponse.json({ items: [], pages: 0, total: 0 })),
    http.post(`${api}/scopes/list`, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      return HttpResponse.json({
        items: [{ id: page === 1 ? "project" : "machine" }],
        total: 21,
        pages: 2,
        page,
        size: 20,
      });
    }),
  );
  const router = open(`${workspace}?tab=peers&scopes=1`);
  await screen.findByText("project");
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText("machine");
  expect(router.state.location.search).toContain("page=2");
  fireEvent.click(screen.getByRole("checkbox", { name: "Show scopes" }));
  await screen.findByText("No peers found");
  expect(router.state.location.search).toBe("?tab=peers");
});

it("keeps ordinary peers available when scopes are unsupported", async () => {
  peerHandlers();
  server.use(
    http.post(`${api}/scopes/list`, () =>
      HttpResponse.json({ detail: "unsupported" }, { status: 404 }),
    ),
  );
  open(`${workspace}?tab=peers&scopes=1`);
  await screen.findByText("Could not load scope data");
  await screen.findByRole("link", { name: "alice" });
  fireEvent.click(screen.getByRole("checkbox", { name: "Show scopes" }));
  expect(screen.queryByText("Could not load scope data")).toBeNull();
  screen.getByRole("link", { name: "alice" });
});

it("opens a scope observer from conclusions without a peer lookup", async () => {
  scopeHandlers();
  server.use(
    http.post(`${api}/conclusions/list`, () =>
      HttpResponse.json({
        page: 1,
        pages: 1,
        total: 1,
        size: 50,
        items: [
          {
            id: "x",
            content: "test",
            level: "explicit",
            observer_id: "scope.machine",
            observed_id: "alice",
            created_at: "2026-01-01T00:00:00Z",
          },
        ],
      }),
    ),
  );
  open(`${workspace}?tab=conclusions`);
  fireEvent.click(await screen.findByRole("link", { name: /Observer: Scope · machine/ }));
  await screen.findByText("trip");
  expect(requests.some((r) => r.url.includes("/peers/"))).toBe(false);
  fireEvent.click(screen.getByRole("link", { name: "Back" }));
  await screen.findByText("test");
});

it("hides empty scope metadata while keeping member sessions visible", async () => {
  scopeHandlers();
  server.use(
    http.get(`${api}/scopes/machine`, () => HttpResponse.json({ id: "machine", metadata: {} })),
  );
  open(`${workspace}/peers/scope.machine`);
  await screen.findByText("trip");
  expect(screen.queryByText("Metadata")).toBeNull();
});

it("stops at a missing scope without initializing a peer or requesting members", async () => {
  server.use(
    http.get(`${api}/scopes/missing`, () =>
      HttpResponse.json({ detail: "missing" }, { status: 404 }),
    ),
  );
  open(`${workspace}/peers/scope.missing`);
  await screen.findByText("Could not load scope data");
  expect(requests.map((r) => `${r.method} ${r.url}`)).toEqual([`GET ${api}/scopes/missing`]);
});

it("returns through the original message page to the filtered conclusions", async () => {
  peerHandlers();
  server.use(
    http.post(`${api}/conclusions/list`, () =>
      HttpResponse.json({
        page: 2,
        pages: 2,
        size: 50,
        total: 51,
        items: [
          {
            id: "c",
            observer_id: "a #1",
            observed_id: "alice",
            session_id: "travel",
            content: "Sydney train",
            level: "explicit",
            created_at: "2026-01-01T00:00:00Z",
          },
        ],
      }),
    ),
    http.get(`${api}/sessions/travel/summaries`, () => HttpResponse.json({ id: "travel" })),
    http.post(`${api}/sessions/travel/messages/list`, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      return HttpResponse.json({
        page,
        pages: 2,
        size: 50,
        total: 51,
        items: [
          {
            id: String(page),
            content: page === 1 ? "latest" : "earliest",
            peer_id: "alice",
            workspace_id: "team",
            session_id: "travel",
            created_at: "2026-01-01T00:00:00Z",
          },
        ],
      });
    }),
  );
  const search = "?tab=conclusions&page=2&q=train&observed=alice&sort=oldest";
  const router = open(workspace + search);
  await screen.findByText("Sydney train");
  expect(screen.getByRole("link", { name: "Observer: a #1" }).getAttribute("href")).toBe(
    `${workspace}/peers/a%20%231`,
  );
  expect(screen.getByRole("link", { name: "Observed: alice" }).getAttribute("href")).toBe(
    `${workspace}/peers/alice`,
  );
  fireEvent.click(screen.getByRole("link", { name: "Session: travel" }));
  fireEvent.click(await screen.findByRole("button", { name: "Older messages" }));
  await screen.findByText("earliest");
  fireEvent.click(screen.getByRole("link", { name: "alice" }));
  await screen.findByText("Profile");
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Card" }), { button: 0 });
  await screen.findByText("Reader");
  expect(router.state.location.search).toBe("?view=card");
  fireEvent.click(screen.getByRole("link", { name: "Back" }));
  await screen.findByText("earliest");
  expect(router.state.location.search).toBe("?page=2");
  fireEvent.click(screen.getByRole("link", { name: "Back" }));
  await screen.findByText("Sydney train");
  screen.getByDisplayValue("train");
  screen.getByText("Sort: Oldest");
  expect(router.state.location.search).toBe(search);
});

it("keeps page-local filters in the URL and restores them from the session detail", async () => {
  server.use(
    http.post(`${api}/sessions/list`, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      return HttpResponse.json({
        page,
        pages: 2,
        total: 21,
        size: 20,
        items: [{ id: page === 1 ? "first" : "trip" }],
      });
    }),
    http.get(`${api}/sessions/trip/summaries`, () => HttpResponse.json({ id: "trip" })),
    http.post(`${api}/sessions/trip/messages/list`, () =>
      HttpResponse.json({ items: [], total: 0, page: 1, size: 50, pages: 0 }),
    ),
  );
  const router = open(`${workspace}?tab=sessions&page=-1`);
  await screen.findByText("first");
  expect(router.state.location.search).toBe("?tab=sessions");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "trip" } });
  expect(requests).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  fireEvent.click(await screen.findByRole("link", { name: "trip" }));
  await screen.findByText("No messages yet");
  fireEvent.click(screen.getByRole("link", { name: "Back to Sessions" }));
  await screen.findByText("trip");
  screen.getByDisplayValue("trip");
  expect(router.state.location.search).toBe("?tab=sessions&q=trip&page=2");
});

it("opens a bookmarked peer card directly with a safe list fallback", async () => {
  peerHandlers();
  open(`${workspace}/peers/alice?view=card`);
  await screen.findByText("Reader");
  expect(screen.getByRole("link", { name: "Back to Peers" }).getAttribute("href")).toBe(
    `${workspace}?tab=peers`,
  );
  expect(requests).toHaveLength(2);
});

it.each([
  ["peers", "No peers found"],
  ["sessions", "No sessions yet"],
  ["conclusions", "No conclusions yet"],
])("shows an empty %s page even with a bookmarked search", async (tab, title) => {
  server.use(
    http.post(`${api}/${tab}/list`, () =>
      HttpResponse.json({ items: [], total: 0, page: 1, size: 20, pages: 0 }),
    ),
  );
  const router = open(`${workspace}?tab=${tab}&q=missing&page=9007199254740992`);
  await screen.findByText(title);
  expect(router.state.location.search).toBe(`?tab=${tab}&q=missing`);
  expect(new URL(requests[0].url).searchParams.get("page")).toBe("1");
});

it("shows page-local filter summary, supports Escape/Clear reset, and navigates on row click", async () => {
  server.use(
    http.post(`${api}/peers/list`, () =>
      HttpResponse.json({
        page: 1,
        pages: 2,
        size: 20,
        total: 25,
        items: [
          { id: "alice", created_at: "2026-01-01T00:00:00Z" },
          { id: "bob", created_at: "2026-01-02T00:00:00Z" },
        ],
      }),
    ),
    http.post(`${api}/peers/bob/representation`, () =>
      HttpResponse.json({ representation: "Bob profile" }),
    ),
  );
  open(`${workspace}?tab=peers`);
  await screen.findByText("alice");
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "bob" } });
  screen.getByText("Showing 1 of 2 on page 1");
  expect(screen.queryByText("alice")).toBeNull();

  fireEvent.keyDown(input, { key: "Escape" });
  screen.getByText("alice");
  expect(screen.queryByText("Showing 1 of 2 on page 1")).toBeNull();

  fireEvent.change(input, { target: { value: "bob" } });
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  screen.getByText("alice");

  const bobRow = screen.getByText("bob").closest("tr");
  expect(bobRow).not.toBeNull();
  if (bobRow) fireEvent.click(bobRow);
  await screen.findByText("Bob profile");
});

it("opens peer actions from the three-dot menu and supports select-all bulk selection", async () => {
  peerHandlers();
  server.use(
    http.post(`${api}/peers/list`, () =>
      HttpResponse.json({
        page: 1,
        pages: 1,
        size: 20,
        total: 2,
        items: [
          { id: "alice", created_at: "2026-01-01T00:00:00Z" },
          { id: "bob", created_at: "2026-01-02T00:00:00Z" },
        ],
      }),
    ),
  );
  const router = open(`${workspace}?tab=peers`);
  await screen.findByText("alice");

  fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
  screen.getByText("2 selected");
  fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
  expect(screen.queryByText("2 selected")).toBeNull();

  const [aliceMenu] = screen.getAllByRole("button", { name: "Actions" });
  fireEvent.pointerDown(aliceMenu, { button: 0, ctrlKey: false });
  fireEvent.keyDown(aliceMenu, { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: "Card" }));
  await screen.findByText("Reader");
  expect(router.state.location.search).toBe("?view=card");
});

it("shows a single slow notice across multiple scope members and refreshes backfill status", async () => {
  let state: "pending" | "completed" = "pending";
  let releaseStatus!: () => void;
  const firstStatus = new Promise<void>((resolve) => {
    releaseStatus = resolve;
  });
  server.use(
    http.get(`${api}/scopes/machine`, () =>
      HttpResponse.json({ id: "machine", metadata: {}, created_at: "2026-01-01T00:00:00Z" }),
    ),
    http.post(`${api}/scopes/machine/sessions/list`, () =>
      HttpResponse.json({
        items: [{ id: "trip-1" }, { id: "trip-2" }, { id: "trip-3" }],
        total: 3,
        pages: 1,
        page: 1,
        size: 20,
      }),
    ),
    http.get(`${api}/scopes/machine/status`, async () => {
      if (state === "pending") await firstStatus;
      return HttpResponse.json({
        backfill_status: {
          "trip-1": { state, docs_copied: state === "completed" ? 4 : null },
        },
      });
    }),
  );
  vi.useFakeTimers();
  try {
    let statusCalls = 0;
    server.use(
      http.get(`${api}/scopes/machine/status`, async ({ request }) => {
        statusCalls += 1;
        if (statusCalls <= 2) {
          await new Promise<void>((resolve) => {
            request.signal.addEventListener("abort", () => resolve());
            firstStatus.then(resolve);
          });
        }
        return HttpResponse.json({
          backfill_status: {
            "trip-1": { state, docs_copied: state === "completed" ? 4 : null },
          },
        });
      }),
    );
    const router = createMemoryRouter(
      [{ path: "/workspaces/:wid/peers/:pid", element: <PeerDetailPage /> }],
      { initialEntries: [`${workspace}/peers/scope.machine`] },
    );
    render(
      <HonchoProvider queries={{ gcTime: 0 }}>
        <RouterProvider router={router} />
      </HonchoProvider>,
    );
    await act(() => vi.advanceTimersByTimeAsync(100));
    screen.getByText("trip-1");
    screen.getByText("trip-3");
    await act(() => vi.advanceTimersByTimeAsync(4100));
    expect(screen.getAllByText(/Still waiting for Honcho/)).toHaveLength(1);
    releaseStatus();
    await act(() => vi.advanceTimersByTimeAsync(100));
    screen.getByText("Pending");
    state = "completed";
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await act(() => vi.advanceTimersByTimeAsync(100));
    screen.getByText(/Documents copied: 4/);
  } finally {
    vi.useRealTimers();
  }
});
