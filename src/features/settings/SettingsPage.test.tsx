import { fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { Toaster } from "sonner";
import { expect, it } from "vitest";
import i18n from "@/i18n";
import { defaultApiOrigin, getApiAddress } from "@/lib/honcho";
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

it("allows undo after saving an unreachable origin without requiring a successful probe", async () => {
  server.use(http.get(`${origin}/health`, () => HttpResponse.error()));
  render(<Toaster />);
  render(<SettingsPage />, { wrapper: createQueryWrapper() });
  editAddress(origin);
  fireEvent.click(screen.getByRole("button", { name: "Test Connection" }));
  await screen.findByText(/Could not connect/);
  expect(getApiAddress()).toBe(defaultApiOrigin);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(getApiAddress()).toBe(origin);
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  expect(getApiAddress()).toBe(defaultApiOrigin);
  screen.getByDisplayValue(defaultApiOrigin);
  expect(requests).toHaveLength(1);
});

it("disables Save when unchanged, shows HTTP failure details, and resets modified drafts", async () => {
  server.use(http.get(`${origin}/health`, () => new HttpResponse(null, { status: 503 })));
  render(<SettingsPage />, { wrapper: createQueryWrapper() });
  const save = screen.getByRole("button", { name: "Save" });
  expect(save.hasAttribute("disabled")).toBe(true);
  expect(screen.queryByRole("button", { name: "Reset" })).toBeNull();

  editAddress(origin);
  expect(save.hasAttribute("disabled")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Test Connection" }));
  await screen.findByText(/Could not connect/);
  screen.getByText(/HTTP 503/);

  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  screen.getByDisplayValue(defaultApiOrigin);
  expect(save.hasAttribute("disabled")).toBe(true);
  expect(screen.queryByText(/HTTP 503/)).toBeNull();
});

it("exposes a scalable language dropdown in Settings and switches locales", async () => {
  render(<SettingsPage />, { wrapper: createQueryWrapper() });
  const trigger = screen.getByRole("button", { name: i18n.t("settings:languageTitle") });
  expect(trigger.textContent).toContain("English");
  expect(trigger.textContent).toContain("(en)");

  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
  fireEvent.keyDown(trigger, { key: "Enter" });
  const zhOption = await screen.findByRole("menuitem", { name: /简体中文/ });
  fireEvent.click(zhOption);
  expect(i18n.language).toBe("zh-CN");
  await i18n.changeLanguage("en");
});
