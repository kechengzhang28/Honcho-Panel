import {
  ConclusionsView,
  Honcho,
  type PageResponse,
  Peer,
  type PeerResponse,
  type QueueStatusResponse,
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

export function useApiAddress() {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storageKey) || defaultApiOrigin,
  );
}

export function configureApiUrl(url: string) {
  if (!isApiOrigin(url)) throw new Error("Invalid API origin");
  localStorage.setItem(storageKey, new URL(url).origin);
  window.dispatchEvent(new Event(changed));
}

export function isApiOrigin(address: string) {
  try {
    const url = new URL(address);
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

function createSdk(baseURL: string, operation: Operation) {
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
    const signal = options.signal
      ? AbortSignal.any([options.signal, controller.signal])
      : controller.signal;
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      return await request<T>(method, path, { ...options, signal });
    } catch (error) {
      if (controller.signal.aborted) throw new TimeoutError();
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
  return client;
}

export async function testConnection(address: string): Promise<boolean> {
  if (!isApiOrigin(address)) return false;
  try {
    const client = createSdk(new URL(address).origin, "health");
    const health = await client.http.get<{ status: string }>("/health");
    return health?.status === "ok";
  } catch {
    return false;
  }
}

function segment(id: string) {
  if (!id || id === "." || id === "..") throw new Error("Invalid resource ID");
  return encodeURIComponent(id);
}

// Honcho's workspace-scoped convenience methods initialize missing resources.
// Bind the public SDK resources to the transport directly for existing data.
export function createPanelClient(baseURL: string, retry = false) {
  // Defer validation until a request so a bad saved URL can be fixed in Settings.
  const clients: Partial<Record<Operation, Honcho>> = {};
  function sdk(operation: Operation = "read") {
    if (!isApiOrigin(baseURL)) throw new Error("Invalid API origin");
    const key = retry && (operation === "read" || operation === "compute") ? "retry" : operation;
    clients[key] ??= createSdk(baseURL, key);
    return clients[key];
  }
  const path = (wid: string) => `/v3/workspaces/${segment(wid)}`;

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
      const status = await sdk().http.get<QueueStatusResponse>(`${path(wid)}/queue/status`);
      return {
        totalWorkUnits: status.total_work_units,
        completedWorkUnits: status.completed_work_units,
        inProgressWorkUnits: status.in_progress_work_units,
        pendingWorkUnits: status.pending_work_units,
      };
    },
    peers,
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
          createdAt: s.created_at,
          isActive: s.is_active,
        })),
      };
    },
    session: (wid: string, id: string, operation: "read" | "compute" | "write" = "read") =>
      new Session(segment(id), segment(wid), sdk(operation).http),
    conclusions: (wid: string) => new WorkspaceConclusions(sdk().http, segment(wid)),
    conclusionView: (wid: string, observer: string, observed: string) =>
      new ConclusionsView(sdk("compute").http, segment(wid), observer, observed),
    deleteConclusion: (wid: string, id: string) =>
      sdk("write").http.delete<void>(`${path(wid)}/conclusions/${segment(id)}`),
  };
}
