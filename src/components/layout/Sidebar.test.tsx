import { useQueryClient } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { Sidebar } from "./Sidebar";

function Refresh() {
  const client = useQueryClient();
  return (
    <button type="button" onClick={() => void client.refetchQueries()}>
      Refresh
    </button>
  );
}

it("reports workspace connectivity even when a failed refresh keeps cached workspaces", async () => {
  const endpoint = `${defaultApiOrigin}/v3/workspaces/list`;
  server.use(
    http.post(endpoint, () =>
      HttpResponse.json({
        items: [{ id: "alpha" }],
        page: 1,
        size: 100,
        total: 1,
        pages: 1,
      }),
    ),
  );
  render(
    <MemoryRouter>
      <Sidebar />
      <Refresh />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  expect(screen.getByRole("status").textContent).toContain("Loading");
  await screen.findByText("Connected to Honcho");
  server.use(http.post(endpoint, () => new HttpResponse(null, { status: 503 })));
  fireEvent.click(screen.getByText("Refresh"));
  await screen.findByText("Disconnected");
  screen.getByText("alpha");
  expect(requests.map((r) => r.url.split("?")[0])).toEqual([endpoint, endpoint]);
});
