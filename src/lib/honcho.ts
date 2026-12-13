import {
  ConnectionError,
  Honcho,
  HonchoError,
  type PageResponse,
  Peer,
  type PeerResponse,
  type QueueStatusResponse,
  type ScopeResponse,
  type ScopeStatusResponse,
  Session,
  type SessionResponse,
  TimeoutError,
  WorkspaceConclusions,
} from "@honcho-ai/sdk";
import { useSyncExternalStore } from "react";

const storageKey = "honcho_api_url";
export const defaultApiOrigin = "http://localhost:8000";
const changed = "honcho-api-changed";

function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("storage", listener);
  };
}

export function getApiAddress() {
  return localStorage.getItem(storageKey) || defaultApiOrigin;
}

export function useApiAddress() {
  return useSyncExternalStore(subscribe, getApiAddress);
}

export function configureApiUrl(url: string) {
  if (!isApiOrigin(url)) throw new Error("Invalid API origin");
  localStorage.setItem(storageKey, new URL(url).origin);
  window.dispatchEvent(new Event(changed));
}

export function isApiOrigin(address: string) {
  try {
    // URL silently repairs missing slashes and resolves paths such as /a/..
    const value = address.trim();
    if (!/^https?:\/\/[^/\\?#@\s]+\/?$/i.test(value)) return false;
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      url.pathname === "/" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

const limits = {
  health: 5000,
  read: 3000,
  retry: 10000,
  write: 15000,
  compute: 30000,
  chat: 60000,
};
type Operation = keyof typeof limits;

// The SDK normalizes fetch failures, but response.text() can still reject
// with a native transport error. Keep parsing and programming errors distinct.
function isBodyDisconnect(error: unknown): error is TypeError {
  return (
    error instanceof TypeError &&
    /^(terminated|failed to fetch|load failed|networkerror when attempting to fetch resource\.?|the network connection was lost\.?)$/i.test(
      error.message,
    )
  );
}

function createSdk(baseURL: string, operation: Operation, scope?: AbortSignal) {
  const timeout = limits[operation];
  const client = new Honcho({ baseURL, timeout, maxRetries: 0 });
  // SDK 2.11 stops its timer at response headers. Keep an abort signal active
  // through body consumption for every request, including SDK pagination.
  const http = client.http;
  const request = http.request.bind(http);
  http.request = async <T>(
    method: string,
    path: string,
    options: Parameters<typeof request>[2] = {},
  ) => {
    const controller = new AbortController();
    scope?.throwIfAborted();
    options.signal?.throwIfAborted();
    const cancel = () => controller.abort();
    scope?.addEventListener("abort", cancel);
    options.signal?.addEventListener("abort", cancel);
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      return await request<T>(method, path, { ...options, signal: controller.signal });
    } catch (error) {
      scope?.throwIfAborted();
      options.signal?.throwIfAborted();
      // A stalled error body must not turn a known 403/404 into a retryable timeout.
      if (error instanceof HonchoError && error.status > 0) throw error;
      if (controller.signal.aborted) throw new TimeoutError();
      if (isBodyDisconnect(error)) throw new ConnectionError(error.message);
      throw error;
    } finally {
      clearTimeout(timer);
      scope?.removeEventListener("abort", cancel);
      options.signal?.removeEventListener("abort", cancel);
    }
  };
  return client;
}

export type ConnectionProbeResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "timeout" | "http" | "network" | "health"; status?: number };

export async function probeConnection(
  address: string,
  signal?: AbortSignal,
): Promise<ConnectionProbeResult> {
  if (!isApiOrigin(address)) return { ok: false, reason: "invalid" };
  try {
    const client = createSdk(new URL(address).origin, "health", signal);
    const health = await client.http.get<{ status: string }>("/health");
    return health?.status === "ok" ? { ok: true } : { ok: false, reason: "health" };
  } catch (error) {
    if (error instanceof TimeoutError) return { ok: false, reason: "timeout" };
    if (error instanceof HonchoError && error.status > 0) {
      return { ok: false, reason: "http", status: error.status };
    }
    return { ok: false, reason: "network" };
  }
}

export async function testConnection(address: string, signal?: AbortSignal): Promise<boolean> {
  const result = await probeConnection(address, signal);
  return result.ok;
}

function segment(id: string) {
  if (!id || id === "." || id === "..") throw new Error("Invalid resource ID");
  return encodeURIComponent(id);
}

// Honcho's workspace-scoped convenience methods initialize missing resources.
// Bind the public SDK resources to the transport directly for existing data.
export function createPanelClient(
  baseURL: string,
  { retry, signal }: { retry?: boolean; signal?: AbortSignal } = {},
) {
  // Defer validation until a request so a bad saved URL can be fixed in Settings.
  const clients: Partial<Record<Operation, Honcho>> = {};
  function sdk(operation: Operation = "read") {
    if (!isApiOrigin(baseURL)) throw new Error("Invalid API origin");
    const key = retry && (operation === "read" || operation === "compute") ? "retry" : operation;
    clients[key] ??= createSdk(baseURL, key, signal);
    return clients[key];
  }
  const path = (wid: string) => `/v3/workspaces/${segment(wid)}`;

  const scopePath = (wid: string, name: string) => `${path(wid)}/scopes/${segment(name)}`;
  async function peers(wid: string, page: number, size: number, peerId?: string) {
    const data = await sdk().http.post<PageResponse<PeerResponse>>(`${path(wid)}/peers/list`, {
      query: { page, size },
      body: peerId ? { filters: { id: peerId } } : {},
    });
    return { ...data, items: data.items.map((p) => ({ id: p.id, createdAt: p.created_at })) };
  }

  return {
    async workspaces() {
      const ids: string[] = [];
      for await (const id of await sdk().workspaces({ size: 100 })) ids.push(id);
      return ids;
    },
    async queueStatus(wid: string) {
      // SDK 2.11 omits the failure counter returned by newer servers.
      type Counts = Omit<QueueStatusResponse, "sessions"> & { failed_work_units?: number };
      const status = await sdk().http.get<Counts & { sessions?: Record<string, Counts> | null }>(
        `${path(wid)}/queue/status`,
      );
      return {
        totalWorkUnits: status.total_work_units,
        completedWorkUnits: status.completed_work_units,
        failedWorkUnits: status.failed_work_units,
        inProgressWorkUnits: status.in_progress_work_units,
        pendingWorkUnits: status.pending_work_units,
        sessionFailures: Object.entries(status.sessions ?? {})
          .flatMap(([uid, counts]) => {
            const failed = counts.failed_work_units ?? 0;
            return failed > 0 ? [{ uid, failed }] : [];
          })
          .sort((a, b) => b.failed - a.failed || a.uid.localeCompare(b.uid)),
      };
    },
    peers,
    async scopes(wid: string, page: number, size: number) {
      const data = await sdk().http.post<PageResponse<ScopeResponse>>(`${path(wid)}/scopes/list`, {
        query: { page, size },
        body: {},
      });
      return {
        ...data,
        items: data.items.map((s) => ({
          id: `scope.${s.id}`,
          name: s.id,
          createdAt: s.created_at,
        })),
      };
    },
    async scope(wid: string, name: string) {
      const data = await sdk().http.get<ScopeResponse>(scopePath(wid, name));
      return data.id === name
        ? { name: data.id, createdAt: data.created_at, metadata: data.metadata ?? {} }
        : null;
    },
    async scopeSessions(wid: string, name: string, page: number, size: number) {
      const data = await sdk().http.post<PageResponse<SessionResponse>>(
        `${scopePath(wid, name)}/sessions/list`,
        { query: { page, size }, body: {} },
      );
      return { ...data, items: data.items.map((s) => s.id) };
    },
    async scopeStatus(wid: string, name: string) {
      const data = await sdk().http.get<ScopeStatusResponse>(`${scopePath(wid, name)}/status`);
      return data.backfill_status ?? {};
    },
    async peerDetail(wid: string, id: string) {
      const page = await peers(wid, 1, 1, id);
      return page.items.find((peer) => peer.id === id) ?? null;
    },
    peer: (wid: string, id: string, operation: "read" | "compute" | "chat" = "read") =>
      new Peer(segment(id), segment(wid), sdk(operation).http),
    async sessions(wid: string, page: number, size: number) {
      const data = await sdk().http.post<PageResponse<SessionResponse>>(
        `${path(wid)}/sessions/list`,
        {
          query: { page, size },
          body: {},
        },
      );
      return {
        ...data,
        items: data.items.map((s) => ({
          id: s.id,
          uid: s.uid,
          createdAt: s.created_at,
          isActive: s.is_active,
        })),
      };
    },
    session: (wid: string, id: string, operation: "read" | "compute" | "write" = "read") =>
      new Session(segment(id), segment(wid), sdk(operation).http),
    conclusions: (wid: string) => new WorkspaceConclusions(sdk().http, segment(wid)),
    deleteConclusion: (wid: string, id: string) =>
      sdk("write").http.delete<void>(`${path(wid)}/conclusions/${segment(id)}`),
  };
}
