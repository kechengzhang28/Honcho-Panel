import { fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import i18n from "@/i18n";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { SettingsPage } from "./SettingsPage";

const origin = "https://candidate.example.test";

function editAddress(value: string) {
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value } });
  return input;
}

it.each(["test", "save"] as const)("blocks an address with a path on %s", (action) => {
  render(<SettingsPage />, { wrapper: createQueryWrapper() });
  const input = editAddress(`${origin}/v3`);
  fireEvent.click(screen.getByRole("button", { name: i18n.t(`common:button.${action}`) }));
  expect(screen.getByText(i18n.t("settings:invalidApiUrl"))).toBeTruthy();
  expect(document.activeElement).toBe(input);
  expect(requests).toHaveLength(0);
  expect(localStorage.getItem("honcho_api_url")).toBeNull();
});

it("tests the draft, clears stale feedback on edit and saves only the submitted origin", async () => {
  server.use(http.get(`${origin}/health`, () => HttpResponse.json({ status: "ok" })));
  render(<SettingsPage />, { wrapper: createQueryWrapper() });
  editAddress(`  ${origin}/  `);
  fireEvent.click(screen.getByRole("button", { name: i18n.t("common:button.test") }));
  const connected = i18n.t("settings:connected");
  await screen.findByText(connected);
  expect(localStorage.getItem("honcho_api_url")).toBeNull();
  editAddress("  https://saved.example.test/  ");
  expect(screen.queryByText(connected)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: i18n.t("common:button.save") }));
  expect(localStorage.getItem("honcho_api_url")).toBe("https://saved.example.test");
  expect(requests.map((request) => request.url)).toEqual([`${origin}/health`]);
});
