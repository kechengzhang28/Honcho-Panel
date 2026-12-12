import { act, renderHook } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { requests, server } from "@/test/setup";
import { useApiUrl, useConnectionTest } from "./hooks";

it("trims and persists a saved API address across mounts", () => {
  const first = renderHook(useApiUrl);
  act(() => first.result.current.saveApiUrl(" https://api.example.test  "));
  first.unmount();
  expect(renderHook(useApiUrl).result.current.apiUrl).toBe("https://api.example.test");
});

it("rejects invalid origins before making a request or changing storage", async () => {
  const { result } = renderHook(() => ({ ...useApiUrl(), ...useConnectionTest() }));
  for (const address of [
    "invalid",
    "https://api.example.test/v3",
    "file:///",
    "https://user@example.test",
  ]) {
    expect(() => result.current.saveApiUrl(address)).toThrow();
    await act(async () => {
      expect(await result.current.test(address)).toBe(false);
    });
  }
  expect(localStorage.getItem("honcho_api_url")).toBeNull();
  expect(requests).toHaveLength(0);
});

it.each([
  200, 503,
])("reports a %i health response through the development proxy", async (status) => {
  const url = `${window.location.origin}/health`;
  server.use(http.get(url, () => HttpResponse.json({ status: "ok" }, { status })));
  const { result } = renderHook(useConnectionTest);
  await act(async () => {
    await result.current.test("https://api.example.test");
  });
  expect(requests.map((r) => r.url)).toEqual([url]);
  expect(result.current.isTesting).toBe(false);
  expect(result.current.isConnected).toBe(status === 200);
  act(() => result.current.reset());
  expect(result.current.isConnected).toBeNull();
});
