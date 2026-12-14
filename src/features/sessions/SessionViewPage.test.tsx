import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { expect, it, vi } from "vitest";
import { defaultApiOrigin } from "@/lib/honcho";
import "@/i18n";
import { HonchoProvider } from "@/lib/HonchoProvider";
import { requests, server } from "@/test/setup";
import { SessionViewPage } from "./SessionViewPage";

const root = `${defaultApiOrigin}/v3/workspaces/team/sessions/chat`;
const url = `${root}/messages/list`;
const summaries = `${root}/summaries`;
const summaryRequests = () => requests.filter((request) => request.url === summaries);
const messageRequests = () => requests.filter((request) => request.url.startsWith(url));

function history(page: number, total: number) {
  const end = total - (page - 1) * 50;
  return HttpResponse.json({
    page,
    size: 50,
    total,
    pages: Math.ceil(total / 50),
    items: Array.from({ length: Math.min(50, end) }, (_, i) => ({
      id: String(end - i),
      peer_id: ["alice", "bob", "carol"][i % 3],
      session_id: "chat",
      workspace_id: "team",
      created_at: "2026-01-01T00:00:00Z",
      content: `Message ${end - i}`,
    })),
  });
}

function renderSession() {
  render(
    <HonchoProvider queries={{ retryDelay: 0, gcTime: Infinity }}>
      <MemoryRouter initialEntries={["/workspaces/team/sessions/chat"]}>
        <Link to="/workspaces/team/sessions/other">Other session</Link>
        <Link to="/workspaces/another/sessions/chat">Other workspace</Link>
        <Routes>
          <Route path="/workspaces/:wid" element={<p>Workspace list</p>} />
          <Route path="/workspaces/:wid/sessions/:sid" element={<SessionViewPage />} />
        </Routes>
      </MemoryRouter>
    </HonchoProvider>,
  );
}

it("pages through 120 messages in chronological batches without reloading summaries", async () => {
  server.use(
    http.get(summaries, () =>
      HttpResponse.json({
        id: "chat",
        short_summary: { content: "Travel plans" },
        long_summary: { content: "Details" },
      }),
    ),
    http.post(url, ({ request }) =>
      history(Number(new URL(request.url).searchParams.get("page")), 120),
    ),
  );
  renderSession();
  await screen.findByText("Travel plans");
  screen.getByText("Details");
  await screen.findByText("71–120 of 120");
  for (const peer of ["alice", "bob", "carol"])
    expect(screen.getAllByText(peer).length).toBeGreaterThan(0);
  const timestamp = new Date("2026-01-01T00:00:00Z").toLocaleString("en");
  expect(screen.getAllByText(timestamp)).toHaveLength(50);
  const visible = () => screen.getAllByText(/^Message \d+$/).map((el) => el.textContent);
  const latest = visible();
  fireEvent.click(screen.getByRole("button", { name: "Older messages" }));
  await screen.findByText("21–70 of 120");
  const middle = visible();
  fireEvent.click(screen.getByRole("button", { name: "Older messages" }));
  await screen.findByText("1–20 of 120");
  expect([...visible(), ...middle, ...latest]).toEqual(
    Array.from({ length: 120 }, (_, i) => `Message ${i + 1}`),
  );
  expect(screen.getByRole("button", { name: "Older messages" }).hasAttribute("disabled")).toBe(
    true,
  );
  fireEvent.click(screen.getByRole("button", { name: "Newer messages" }));
  await screen.findByText("21–70 of 120");
  expect(summaryRequests()).toHaveLength(1);
  expect(messageRequests().map((r) => [r.method, new URL(r.url).search])).toEqual(
    [1, 2, 3].map((page) => ["POST", `?page=${page}&size=50&reverse=true`]),
  );
  expect(requests).toHaveLength(4);
});

it("resets the page and isolates messages and summaries across sessions and workspaces", async () => {
  const route = `${defaultApiOrigin}/v3/workspaces/:wid/sessions/:sid`;
  server.use(
    http.get(`${route}/summaries`, ({ params }) =>
      HttpResponse.json({
        id: params.sid,
        short_summary: { content: `${params.wid}/${params.sid}` },
      }),
    ),
    http.post(`${route}/messages/list`, ({ request, params }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      return history(page, params.wid === "another" ? 0 : params.sid === "other" ? 2 : 51);
    }),
  );
  renderSession();
  await screen.findByText("team/chat");
  fireEvent.click(await screen.findByRole("button", { name: "Older messages" }));
  await screen.findByText("1–1 of 51");
  fireEvent.click(screen.getByText("Other session"));
  await screen.findByText("team/other");
  await screen.findByText("Messages: 2");
  screen.getByText("Message 2");
  expect(screen.queryByText("team/chat")).toBeNull();
  fireEvent.click(screen.getByText("Other workspace"));
  await screen.findByText("another/chat");
  await screen.findByText("No messages yet");
  expect(screen.queryByText("Message 2")).toBeNull();
  expect(
    requests.filter((r) => r.method === "POST").map((r) => new URL(r.url).searchParams.get("page")),
  ).toEqual(["1", "2", "1", "1"]);
});

it("allows 30 seconds for summaries, retries once for 10 seconds and allows manual recovery", async () => {
  server.use(
    http.post(url, () => history(1, 2)),
    http.get(summaries, async ({ request }) => {
      await new Promise((resolve) => request.signal.addEventListener("abort", resolve));
      return HttpResponse.error();
    }),
  );
  vi.useFakeTimers();
  try {
    renderSession();
    await act(() => vi.advanceTimersByTimeAsync(4000));
    screen.getByText(/Still waiting for Honcho/);
    await act(() => vi.advanceTimersByTimeAsync(25990));
    expect(summaryRequests()).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(summaryRequests()).toHaveLength(2);
    expect(screen.queryByText(/The request timed out/)).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(10000));
    screen.getByText(/The request timed out/);
    expect(screen.queryByText(/Still waiting for Honcho/)).toBeNull();
    expect(summaryRequests()).toHaveLength(2);
  } finally {
    vi.useRealTimers();
  }
  screen.getByText("Message 1");
  server.use(
    http.get(summaries, () => HttpResponse.json({ long_summary: { content: "Recovered" } })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("Recovered");
  expect(summaryRequests()).toHaveLength(3);
  expect(messageRequests()).toHaveLength(1);
});

it.each([
  [404, 1],
  [503, 2],
])("makes the expected number of requests on HTTP %i and recovers on manual retry", async (status, attempts) => {
  server.use(
    http.get(summaries, () => HttpResponse.json({ id: "chat" })),
    http.post(url, () => HttpResponse.json({ detail: "unavailable" }, { status })),
  );
  renderSession();
  const retry = await screen.findByRole("button", { name: "Try again" });
  if (status === 404) screen.getByText("Session not found");
  expect(screen.queryByText("No messages yet")).toBeNull();
  expect(messageRequests()).toHaveLength(attempts);
  server.use(http.post(url, () => history(1, 0)));
  fireEvent.click(retry);
  await screen.findByText("No messages yet");
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  expect(messageRequests()).toHaveLength(attempts + 1);
});

it("jumps straight to the latest page and deletes the session from the detail header", async () => {
  server.use(
    http.get(summaries, () => HttpResponse.json({ id: "chat" })),
    http.post(url, ({ request }) =>
      history(Number(new URL(request.url).searchParams.get("page")), 120),
    ),
    http.delete(root, () => new HttpResponse(null, { status: 204 })),
  );
  renderSession();
  await screen.findByText("71–120 of 120");
  expect(screen.queryByRole("button", { name: "Latest" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Older messages" }));
  await screen.findByText("21–70 of 120");
  fireEvent.click(screen.getByRole("button", { name: "Latest" }));
  await screen.findByText("71–120 of 120");

  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  await screen.findByText("Workspace list");
  expect(requests.filter((r) => r.method === "DELETE")).toHaveLength(1);
  expect(requests.slice(requests.findIndex((r) => r.method === "DELETE") + 1)).toEqual([]);
});
