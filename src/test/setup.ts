import { cleanup } from "@testing-library/react";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

export const server = setupServer();
export const requests: Request[] = [];

beforeAll(() => {
  server.events.on("request:start", ({ request }) => requests.push(request.clone()));
  server.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  requests.length = 0;
  localStorage.clear();
});

afterAll(() => server.close());
