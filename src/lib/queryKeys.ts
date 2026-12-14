const workspaces = ["workspaces"] as const;
const workspace = (wid: string) => [...workspaces, wid] as const;

function collection(resource: "peers" | "sessions" | "conclusions" | "scopes") {
  const all = (wid: string) => [...workspace(wid), resource] as const;
  const lists = (wid: string) => [...all(wid), "list"] as const;
  return {
    all,
    lists,
    list: (wid: string, page: number, size: number) => [...lists(wid), { page, size }] as const,
    detail: (wid: string, id: string) => [...all(wid), "detail", id] as const,
  };
}

const sessions = collection("sessions");
const scopes = collection("scopes");
const peers = collection("peers");

export interface RepresentationOptions {
  sessionId?: string;
  includeMostFrequent?: boolean;
  maxConclusions?: number;
}

export const keys = {
  workspaces,
  workspace,
  workspaceList: ["workspace-list"] as const,
  queue: (wid: string) => [...workspace(wid), "queue"] as const,
  conclusions: collection("conclusions"),
  sessions: {
    ...sessions,
    listsBySize: (wid: string, size: number) => [...sessions.lists(wid), { size }] as const,
    summaries: (wid: string, id: string) => [...sessions.detail(wid, id), "summaries"] as const,
    messages: (wid: string, id: string, page: number, size: number) =>
      [...sessions.detail(wid, id), "messages", { page, size, reverse: true }] as const,
  },
  peers: {
    ...peers,
    card: (wid: string, id: string) => [...peers.detail(wid, id), "card"] as const,
    representation: (wid: string, id: string, options?: RepresentationOptions) =>
      [...peers.detail(wid, id), "repr", options] as const,
  },
  scopes: {
    ...scopes,
    status: (wid: string, name: string) => [...scopes.detail(wid, name), "status"] as const,
    sessions: (wid: string, name: string, page: number, size: number) =>
      [...scopes.detail(wid, name), "sessions", { page, size }] as const,
  },
};
