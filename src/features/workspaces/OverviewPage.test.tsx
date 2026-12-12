import { render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { OverviewPage } from "./OverviewPage";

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
