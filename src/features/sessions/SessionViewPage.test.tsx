import { act, fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it, vi } from "vitest";
import { defaultApiOrigin } from "@/lib/honcho";
import "@/i18n";
import { HonchoProvider } from "@/lib/HonchoProvider";
import { requests, server } from "@/test/setup";
import { SessionViewPage } from "./SessionViewPage";

const path = "/v3/workspaces/team/sessions/chat/context";
const url = defaultApiOrigin + path;

function renderSession() {
  render(
    <HonchoProvider queries={{ retryDelay: 0, gcTime: 0 }}>
      <MemoryRouter initialEntries={["/workspaces/team/sessions/chat"]}>
        <Routes>
          <Route path="/workspaces/:wid/sessions/:sid" element={<SessionViewPage />} />
        </Routes>
      </MemoryRouter>
    </HonchoProvider>,
  );
}

it("renders the session summary and messages from one read-only context request", async () => {
  server.use(
    http.get(url, () =>
      HttpResponse.json({
        summary: { content: "Travel plans" },
        messages: ["alice", "bob", "carol"].map((peer_id, index) => ({
          id: String(index),
          peer_id,
          session_id: "chat",
          workspace_id: "team",
          created_at: "2026-01-01T00:00:00Z",
          content: ["Where?", "Sydney", "When?"][index],
        })),
      }),
    ),
  );
  renderSession();
  await screen.findByText("Travel plans");
  screen.getByText("Messages in context: 3");
  screen.getByText("alice");
  screen.getByText("bob");
  screen.getByText("carol");
  const timestamp = new Date("2026-01-01T00:00:00Z").toLocaleString("en");
  expect(screen.getAllByText(timestamp)).toHaveLength(3);
  screen.getByText("Where?");
  screen.getByText("Sydney");
  expect(screen.queryByText("Assistant")).toBeNull();
  expect(requests.map((r) => [r.method, new URL(r.url).pathname])).toEqual([["GET", path]]);
});

it("allows 30 seconds for context, retries once for 10 seconds and allows manual recovery", async () => {
  server.use(
    http.get(url, async ({ request }) => {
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
    expect(requests).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(requests).toHaveLength(2);
    expect(screen.queryByText(/The request timed out/)).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(10000));
    screen.getByText(/The request timed out/);
    expect(screen.queryByText(/Still waiting for Honcho/)).toBeNull();
    expect(requests).toHaveLength(2);
  } finally {
    vi.useRealTimers();
  }
  server.use(http.get(url, () => HttpResponse.json({ messages: [] })));
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("No messages yet");
  expect(requests).toHaveLength(3);
});

it.each([
  [404, 1],
  [503, 2],
])("makes the expected number of requests on HTTP %i and recovers on manual retry", async (status, attempts) => {
  server.use(http.get(url, () => HttpResponse.json({ detail: "unavailable" }, { status })));
  renderSession();
  const retry = await screen.findByRole("button", { name: "Try again" });
  if (status === 404) screen.getByText("Session not found");
  expect(screen.queryByText("No messages yet")).toBeNull();
  expect(requests).toHaveLength(attempts);
  server.use(http.get(url, () => HttpResponse.json({ messages: [] })));
  fireEvent.click(retry);
  await screen.findByText("No messages yet");
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  expect(requests).toHaveLength(attempts + 1);
});
