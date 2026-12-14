import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { configureApiUrl, useApiAddress } from "@/lib/honcho";
import { requests, server } from "@/test/setup";
import { useConnectionTest } from "./hooks";

it("trims and persists a saved API address across mounts", () => {
  const first = renderHook(useApiAddress);
  act(() => configureApiUrl(" https://api.example.test  "));
  first.unmount();
  expect(renderHook(useApiAddress).result.current).toBe("https://api.example.test");
});

it("rejects invalid origins before making a request or changing storage", async () => {
  const { result } = renderHook(useConnectionTest);
  for (const address of [
    "invalid",
    "https:api.example.test",
    "http:///api.example.test",
    "https://api.example.test/path/..",
    "https://api.example.test?",
    "https://api.example.test#",
    "https://api.example.test/v3",
    "file:///",
    "https://user@example.test",
  ]) {
    expect(() => configureApiUrl(address)).toThrow();
    await act(async () => {
      expect(await result.current.test(address)).toBe(false);
    });
  }
  expect(localStorage.getItem("honcho_api_url")).toBeNull();
  expect(requests).toHaveLength(0);
});

it("aborts a superseded health check and keeps the new result", async () => {
  server.use(
    http.get("https://old.example.test/health", async ({ request }) => {
      await new Promise((resolve) => request.signal.addEventListener("abort", resolve));
      return HttpResponse.error();
    }),
    http.get("https://new.example.test/health", () => HttpResponse.json({ status: "ok" })),
  );
  const { result } = renderHook(useConnectionTest);
  let first!: Promise<boolean>;
  act(() => {
    first = result.current.test("https://old.example.test");
  });
  await waitFor(() => expect(requests).toHaveLength(1));
  await act(async () => {
    await result.current.test("https://new.example.test");
    expect(requests[0].signal.aborted).toBe(true);
    expect(await first).toBe(false);
  });
  expect(result.current.isConnected).toBe(true);
  expect(result.current.isTesting).toBe(false);
});

it.each([
  200, 503,
])("reports a %i health response from the candidate API origin", async (status) => {
  const url = "https://api.example.test/health";
  server.use(http.get(url, () => HttpResponse.json({ status: "ok" }, { status })));
  const { result } = renderHook(useConnectionTest);
  await act(async () => {
    await result.current.test("https://api.example.test");
  });
  expect(requests.map((r) => r.url)).toEqual([url]);
  expect(result.current.isTesting).toBe(false);
  expect(result.current.isConnected).toBe(status === 200);
  expect(result.current.failure).toEqual(
    status === 200 ? null : { ok: false, reason: "http", status: 503 },
  );
  act(() => result.current.reset());
  expect(result.current.isConnected).toBeNull();
  expect(result.current.failure).toBeNull();
});
