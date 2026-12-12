import { fireEvent, render, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { ConclusionsPage } from "@/features/conclusions/ConclusionsPage";
import { SessionListPage } from "@/features/sessions/SessionListPage";
import { defaultApiOrigin } from "@/lib/honcho";
import "@/i18n";
import { createQueryWrapper } from "./query";
import { requests, server } from "./setup";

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
  const trigger = screen.getByRole("button", { name: "Delete" });
  fireEvent.click(trigger);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  expect(requests.map((r) => r.method)).toEqual(["POST", "POST"]);
  fireEvent.click(trigger);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  await screen.findByText("item-0");
  expect(requests.filter((r) => r.method === "DELETE")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
});
