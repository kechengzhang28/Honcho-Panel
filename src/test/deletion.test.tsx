import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { ConclusionsPage } from "@/features/conclusions/ConclusionsPage";
import { SessionListPage } from "@/features/sessions/SessionListPage";
import { defaultApiOrigin } from "@/lib/honcho";
import "@/i18n";
import { createQueryWrapper } from "./query";
import { requests, server } from "./setup";

async function openActionsAndClickDelete(trigger: HTMLElement) {
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
  fireEvent.keyDown(trigger, { key: "Enter" });
  const menuItem = await screen.findByRole("menuitem", { name: "Delete" });
  fireEvent.click(menuItem);
}

it.each([
  ["sessions", SessionListPage, 20],
  ["conclusions", ConclusionsPage, 50],
] as const)("removes confirmed %s immediately and keeps the remaining rows through a failed refresh", async (resource, Page, size) => {
  const root = `${defaultApiOrigin}/v3/workspaces/default/${resource}`;
  let deleted = false;
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.post(`${root}/list`, async () => {
      if (deleted) {
        await pending;
        return HttpResponse.json({ detail: "offline" }, { status: 503 });
      }
      const items = ["remove", "keep"].map((id) => ({
        id,
        content: id,
        observer_id: "alice",
        observed_id: "bob",
        level: "explicit",
        created_at: "2026-01-01T00:00:00Z",
      }));
      return HttpResponse.json({ items, page: 1, size, total: 2, pages: 1 });
    }),
    http.delete(`${root}/remove`, () => {
      deleted = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  await screen.findByText("remove");
  const [remove, keep] = screen.getAllByRole("button", { name: "Actions" });
  await openActionsAndClickDelete(keep);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(document.activeElement).toBe(keep));
  expect(requests).toHaveLength(1);
  await openActionsAndClickDelete(remove);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  try {
    await waitFor(() => expect(requests).toHaveLength(3));
    await waitFor(() => expect(screen.queryByText("remove")).toBeNull());
    expect(screen.getByRole("button", { name: "Actions" }).hasAttribute("disabled")).toBe(true);
  } finally {
    release();
  }
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Actions" }).hasAttribute("disabled")).toBe(false),
  );
  screen.getByText("keep");
  expect(screen.queryByText("remove")).toBeNull();
  expect(requests.map((r) => r.method)).toEqual(["POST", "DELETE", "POST"]);
});

it.each([
  ["sessions", SessionListPage, 20],
  ["conclusions", ConclusionsPage, 50],
] as const)("returns to the remaining %s after confirming deletion of the last page", async (resource, Page, size) => {
  const root = `${defaultApiOrigin}/v3/workspaces/default/${resource}`;
  let deleted = false;
  server.use(
    http.post(`${root}/list`, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      const total = deleted ? size : size + 1;
      const items = Array.from({ length: total }, (_, i) => ({
        id: `item-${i}`,
        content: `item-${i}`,
        created_at: "2026-01-01T00:00:00Z",
        observer_id: "alice",
        observed_id: "bob",
        level: "explicit",
      })).slice((page - 1) * size, page * size);
      return HttpResponse.json({ items, page, size, total, pages: Math.ceil(total / size) });
    }),
    http.delete(`${root}/item-${size}`, () => {
      deleted = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
  await screen.findByText(`item-${size}`);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: `item-${size}` } });
  const trigger = screen.getByRole("button", { name: "Actions" });
  await openActionsAndClickDelete(trigger);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  expect(requests.map((r) => r.method)).toEqual(["POST", "POST"]);
  await openActionsAndClickDelete(trigger);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  await screen.findByText("item-0");
  expect(requests.filter((r) => r.method === "DELETE")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
});

it.each([
  ["sessions", SessionListPage, 20],
  ["conclusions", ConclusionsPage, 50],
] as const)("batch deletes selected %s and keeps failed items selected on partial failure", async (resource, Page, size) => {
  const root = `${defaultApiOrigin}/v3/workspaces/default/${resource}`;
  const deleted = new Set<string>();
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.post(`${root}/list`, () => {
      const items = ["first", "second", "third"]
        .filter((id) => !deleted.has(id))
        .map((id) => ({
          id,
          content: id,
          observer_id: "alice",
          observed_id: "bob",
          level: "explicit",
          created_at: "2026-01-01T00:00:00Z",
        }));
      return HttpResponse.json({ items, page: 1, size, total: items.length, pages: 1 });
    }),
    http.delete(`${root}/:id`, async ({ params }) => {
      if (params.id === "second") {
        await pending;
        return HttpResponse.json({ detail: "locked" }, { status: 403 });
      }
      deleted.add(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  await screen.findByText("first");

  fireEvent.click(screen.getByRole("checkbox", { name: "Select first" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select second" }));
  screen.getByText("2 selected");

  fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Delete 2 items" }),
  );

  try {
    const progress = await screen.findByRole("button", { name: "Processed 1 of 2" });
    expect(progress.hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("checkbox", { name: "Select third" }).hasAttribute("disabled")).toBe(
      true,
    );
  } finally {
    release();
  }
  await waitFor(() => expect(screen.queryByText("first")).toBeNull());
  screen.getByText("second");
  screen.getByText("third");
  // Only the failed item remains selected so the user can retry or inspect it.
  screen.getByText("1 selected");
  expect(screen.getByRole("checkbox", { name: "Select second" }).getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(requests.filter((r) => r.method === "DELETE")).toHaveLength(2);
  server.use(
    http.delete(`${root}/second`, () => {
      deleted.add("second");
      return new HttpResponse(null, { status: 204 });
    }),
  );
  fireEvent.click(await screen.findByRole("button", { name: "Delete selected" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete 1 / }));
  await waitFor(() => expect(screen.queryByText("second")).toBeNull());
  expect(requests.filter((r) => r.method === "DELETE").map((r) => r.url)).toEqual([
    `${root}/first`,
    `${root}/second`,
    `${root}/second`,
  ]);
});
