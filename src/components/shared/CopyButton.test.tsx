import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { toast } from "sonner";
import { afterEach, expect, it, vi } from "vitest";
import { SessionListPage } from "@/features/sessions/SessionListPage";
import "@/i18n";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { server } from "@/test/setup";
import { CopyButton } from "./CopyButton";

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  vi.restoreAllMocks();
});

it("reports a missing clipboard without showing a success indicator", async () => {
  const error = vi.spyOn(toast, "error").mockReturnValue(1);
  render(<CopyButton value="demo" showLabel />);
  fireEvent.click(screen.getByRole("button", { name: "Copy" }));
  await waitFor(() => expect(error).toHaveBeenCalledWith("Could not copy to the clipboard."));
  expect(screen.queryByText("Copied")).toBeNull();
});

it("shows bulk copy success only after the browser accepts the write", async () => {
  const error = vi.spyOn(toast, "error").mockReturnValue(1);
  const success = vi.spyOn(toast, "success").mockReturnValue(2);
  const writeText = vi.fn().mockRejectedValueOnce(new Error("Denied")).mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  server.use(
    http.post(`${defaultApiOrigin}/v3/workspaces/default/sessions/list`, () =>
      HttpResponse.json({ items: [{ id: "demo" }], page: 1, size: 20, total: 1, pages: 1 }),
    ),
  );
  render(
    <MemoryRouter>
      <SessionListPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
  fireEvent.click(await screen.findByRole("checkbox", { name: "Select demo" }));
  const copy = screen.getByRole("button", { name: "Copy IDs" });
  fireEvent.click(copy);
  await waitFor(() => expect(error).toHaveBeenCalledOnce());
  expect(success).not.toHaveBeenCalled();
  expect(screen.queryByText("Copied")).toBeNull();
  fireEvent.click(copy);
  await screen.findByText("Copied");
  expect(writeText).toHaveBeenCalledWith("demo");
  expect(success).toHaveBeenCalledOnce();
});
