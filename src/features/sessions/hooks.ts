import { useBatchDeleteResources, useDeleteResource } from "@/lib/deletion";
import { usePanelQuery } from "@/lib/HonchoProvider";

export function useSessionList(workspaceId: string, page: number, size = 20, enabled = true) {
  return usePanelQuery({
    queryKey: ["workspaces", workspaceId, "sessions", { page, size }],
    queryFn: (client) => client.sessions(workspaceId, page, size),
    enabled: !!workspaceId && enabled,
  });
}

export function useDeleteSession(workspaceId: string) {
  return useDeleteResource(workspaceId, "sessions");
}

export function useBatchDeleteSessions(workspaceId: string) {
  return useBatchDeleteResources(workspaceId, "sessions");
}

export function useSessionSummaries(workspaceId: string, sessionId: string) {
  return usePanelQuery({
    queryKey: ["workspaces", workspaceId, "sessions", sessionId, "summaries"],
    queryFn: (client) => client.session(workspaceId, sessionId, "compute").summaries(),
    enabled: !!workspaceId && !!sessionId,
  });
}

export function useMessageList(workspaceId: string, sessionId: string, page: number, size = 50) {
  return usePanelQuery({
    queryKey: ["workspaces", workspaceId, "sessions", sessionId, "messages", { page, size }],
    queryFn: (client) =>
      client.session(workspaceId, sessionId).messages({ page, size, reverse: true }),
    enabled: !!workspaceId && !!sessionId,
  });
}
