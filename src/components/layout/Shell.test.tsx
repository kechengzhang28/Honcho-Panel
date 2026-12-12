import { fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { expect, it, vi } from "vitest";
import { SessionListPage } from "@/features/sessions/SessionListPage";
import { defaultApiOrigin } from "@/lib/honcho";
import "@/i18n";
import { createQueryWrapper } from "@/test/query";
import { server } from "@/test/setup";
import { Shell } from "./Shell";

vi.mock("./Sidebar", () => ({
  Sidebar: () => <Link to="/workspaces/beta">Switch workspace</Link>,
}));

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
