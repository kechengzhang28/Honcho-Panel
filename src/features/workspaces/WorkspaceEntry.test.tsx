import { act, fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { Link, MemoryRouter, Route, Routes, useParams } from "react-router";
import { expect, it } from "vitest";
import { configureApiUrl, defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { useWorkspaceNavigation } from "./hooks";
import { WorkspaceEntry } from "./WorkspaceEntry";

function page(ids: string[]) {
  return HttpResponse.json({
    items: ids.map((id) => ({ id })),
    page: 1,
    size: 100,
    total: ids.length,
    pages: 1,
  });
}

function Destination() {
  const { wid } = useParams();
  const { selected, query } = useWorkspaceNavigation();
  return (
    <>
      {query.isSuccess && (
        <p>
          {wid ?? "settings"} / {selected}
        </p>
      )}
      <Link to="/settings">Settings</Link>
    </>
  );
}

function open(path = "/") {
  const Wrapper = createQueryWrapper();
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Wrapper>
        <Routes>
          <Route path="/" element={<WorkspaceEntry />} />
          <Route path="/workspaces/:wid" element={<Destination />} />
          <Route path="/settings" element={<Destination />} />
        </Routes>
      </Wrapper>
    </MemoryRouter>,
  );
}

const endpoint = `${defaultApiOrigin}/v3/workspaces/list`;

it("keeps an empty server read-only and retries without creating default", async () => {
  server.use(http.post(endpoint, () => page([])));
  open();
  await screen.findByText("No workspaces");
  expect(screen.getByRole("link", { name: "Settings" }).getAttribute("href")).toBe("/settings");
  server.use(http.post(endpoint, () => page(["team one", "beta"])));
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("team one / team one");
  expect(requests.map((r) => new URL(r.url).pathname)).toEqual(
    Array(2).fill("/v3/workspaces/list"),
  );
});

it("shows a server error with a route to settings instead of the empty state", async () => {
  server.use(http.post(endpoint, () => HttpResponse.json({ detail: "offline" }, { status: 503 })));
  open();
  await screen.findByText("Could not load workspaces");
  expect(screen.queryByText("No workspaces")).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: "Settings" }));
  await screen.findByRole("link", { name: "Settings" });
  expect(screen.queryByText("Could not load workspaces")).toBeNull();
});

it("restores the last valid workspace per server through settings and discards stale IDs", async () => {
  const other = "https://other.example.test";
  server.use(
    http.post(endpoint, () => page(["alpha", "beta"])),
    http.post(`${other}/v3/workspaces/list`, () => page(["other", "beta"])),
  );
  const view = open("/workspaces/beta");
  await screen.findByText("beta / beta");
  fireEvent.click(screen.getByRole("link", { name: "Settings" }));
  await screen.findByText("settings / beta");
  act(() => configureApiUrl(other));
  await screen.findByText("settings / other");
  view.unmount();
  configureApiUrl(defaultApiOrigin);
  const restored = open();
  await screen.findByText("beta / beta");
  restored.unmount();
  server.use(http.post(endpoint, () => page(["alpha"])));
  open();
  await screen.findByText("alpha / alpha");
});
