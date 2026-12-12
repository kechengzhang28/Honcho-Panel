import { fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";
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

it.each([
  [404, 1],
  [503, 4],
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
