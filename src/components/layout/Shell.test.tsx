import { useQueryClient } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { StrictMode } from "react";
import { Link, MemoryRouter, Route, Routes, useNavigate } from "react-router";
import { expect, it, vi } from "vitest";
import { useSessionList } from "@/features/sessions/hooks";
import { SessionListPage } from "@/features/sessions/SessionListPage";
import { defaultApiOrigin } from "@/lib/honcho";
import "@/i18n";
import { HonchoProvider } from "@/lib/HonchoProvider";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { Shell } from "./Shell";

vi.mock("./Sidebar", () => ({
  Sidebar: () => <Link to="/workspaces/beta">Switch workspace</Link>,
}));

const url = `${defaultApiOrigin}/v3/workspaces/alpha/sessions/list`;
const sessions = (id: string) =>
  HttpResponse.json({ items: [{ id }], page: 1, pages: 1, total: 1, size: 20 });

function Refresh() {
  const client = useQueryClient();
  return (
    <button type="button" onClick={() => client.invalidateQueries()}>
      Refresh
    </button>
  );
}

function openSessions() {
  render(
    <HonchoProvider queries={{ gcTime: 0, retryDelay: 0 }}>
      <MemoryRouter initialEntries={["/workspaces/alpha"]}>
        <Refresh />
        <Routes>
          <Route element={<Shell />}>
            <Route path="/workspaces/:wid" element={<SessionListPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </HonchoProvider>,
  );
}

it("shares a read until the last observer leaves, including under StrictMode", async () => {
  server.use(
    http.post(url, async ({ request }) => {
      await new Promise((resolve) => request.signal.addEventListener("abort", resolve));
      return HttpResponse.error();
    }),
  );
  function Subscriber() {
    useSessionList("alpha", 1);
    return null;
  }
  const tree = (both: boolean) => (
    <StrictMode>
      <HonchoProvider>
        <Subscriber />
        {both && <Subscriber />}
      </HonchoProvider>
    </StrictMode>
  );
  vi.useFakeTimers();
  try {
    const view = render(tree(true));
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(requests).toHaveLength(1);
    view.rerender(tree(false));
    expect(requests[0].signal.aborted).toBe(false);
    view.unmount();
    expect(requests[0].signal.aborted).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(15000));
    expect(requests).toHaveLength(1);
  } finally {
    vi.useRealTimers();
  }
});

it("retries a connection lost while reading the response body", async () => {
  const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"items":'));
          controller.error(new TypeError("terminated"));
        },
      }),
    ),
  );
  try {
    server.use(http.post(url, () => sessions("recovered")));
    openSessions();
    await screen.findByText("recovered");
    expect(fetch).toHaveBeenCalledTimes(2);
  } finally {
    fetch.mockRestore();
  }
});

it("does not retry malformed JSON or unrelated type errors", async () => {
  const fetch = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response("invalid JSON"))
    .mockResolvedValueOnce(
      new Response(
        new ReadableStream({
          start(controller) {
            controller.error(new TypeError("invalid argument"));
          },
        }),
      ),
    );
  try {
    openSessions();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await screen.findByText("invalid argument");
    expect(fetch).toHaveBeenCalledTimes(2);
  } finally {
    fetch.mockRestore();
  }
});

it("automatically recovers a stalled list after 3s with a longer second attempt", async () => {
  server.use(
    http.post(url, async ({ request }) => {
      if (requests.length === 1) {
        await new Promise((resolve) => request.signal.addEventListener("abort", resolve));
        return HttpResponse.error();
      }
      await new Promise((resolve) => setTimeout(resolve, 5000));
      return sessions("recovered");
    }),
  );
  vi.useFakeTimers();
  try {
    openSessions();
    await act(() => vi.advanceTimersByTimeAsync(2990));
    expect(requests).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(requests).toHaveLength(2);
    await act(() => vi.advanceTimersByTimeAsync(5100));
    screen.getByText("recovered");
    expect(requests).toHaveLength(2);
  } finally {
    vi.useRealTimers();
  }
});

it("retains cached sessions on transient refresh errors, retries and respects a later 403", async () => {
  server.use(http.post(url, () => sessions("cached")));
  openSessions();
  await screen.findByText("cached");
  server.use(http.post(url, () => HttpResponse.error()));
  fireEvent.click(screen.getByText("Refresh"));
  await screen.findByText(/Some data could not be refreshed/);
  screen.getByText("cached");
  expect(requests).toHaveLength(3);
  server.use(http.post(url, () => sessions("updated")));
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("updated");
  expect(screen.queryByText(/Some data could not be refreshed/)).toBeNull();
  server.use(http.post(url, () => HttpResponse.json({ detail: "denied" }, { status: 403 })));
  fireEvent.click(screen.getByText("Refresh"));
  await screen.findByText(/HTTP 403/);
  expect(screen.queryByText("updated")).toBeNull();
  expect(requests).toHaveLength(5);
});

it.each([
  401, 403, 404,
])("does not revive cached sessions after HTTP %i followed by 503", async (status) => {
  server.use(http.post(url, () => sessions("previous")));
  openSessions();
  await screen.findByText("previous");
  for (const code of [status, 503]) {
    server.use(http.post(url, () => HttpResponse.json({ detail: "error" }, { status: code })));
    fireEvent.click(screen.getByText("Refresh"));
    await screen.findByText(new RegExp(`HTTP ${code}`));
    expect(screen.queryByText("previous")).toBeNull();
    expect(screen.queryByText(/Some data could not be refreshed/)).toBeNull();
  }
  server.use(http.post(url, () => sessions("restored")));
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("restored");
  server.use(http.post(url, () => HttpResponse.error()));
  fireEvent.click(screen.getByText("Refresh"));
  await screen.findByText(/Some data could not be refreshed/);
  screen.getByText("restored");
});

it("clears the session filter when navigating between workspaces", async () => {
  server.use(
    http.post(`${defaultApiOrigin}/v3/workspaces/:wid/sessions/list`, ({ params }) =>
      HttpResponse.json({
        items: [{ id: `${params.wid}-session` }],
        page: 1,
        size: 20,
        total: 1,
        pages: 1,
      }),
    ),
  );
  render(
    <MemoryRouter initialEntries={["/workspaces/alpha"]}>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/workspaces/:wid" element={<SessionListPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  await screen.findByText("alpha-session");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "alpha" } });
  screen.getByDisplayValue("alpha");
  fireEvent.click(screen.getByText("Switch workspace"));
  await screen.findByText("beta-session");
  expect(screen.queryByDisplayValue("alpha")).toBeNull();
  expect(screen.queryByText("alpha-session")).toBeNull();
});

it("starts each detail at the top and restores each history entry on Back", () => {
  render(
    <MemoryRouter initialEntries={["/workspaces/alpha?tab=conclusions&page=2"]}>
      <Routes>
        <Route element={<Shell />}>
          <Route
            path="/workspaces/:wid"
            element={<Link to="/workspaces/alpha/sessions/chat">Chat</Link>}
          />
          <Route
            path="/workspaces/:wid/sessions/:sid"
            element={<Link to="/workspaces/alpha/peers/alice">Alice</Link>}
          />
          <Route path="/workspaces/:wid/peers/:pid" element={<p>Profile</p>} />
        </Route>
      </Routes>
      <Back />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  const main = screen.getByRole("main");
  fireEvent.scroll(main, { target: { scrollTop: 700 } });
  fireEvent.click(screen.getByText("Chat"));
  expect(main.scrollTop).toBe(0);
  fireEvent.scroll(main, { target: { scrollTop: 320 } });
  fireEvent.click(screen.getByText("Alice"));
  expect(main.scrollTop).toBe(0);
  fireEvent.click(screen.getByText("Back"));
  expect(main.scrollTop).toBe(320);
  fireEvent.click(screen.getByText("Back"));
  expect(main.scrollTop).toBe(700);
});

function Back() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Back
    </button>
  );
}
