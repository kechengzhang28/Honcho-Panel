import { useDeleteResource } from "@/lib/deletion";
import { usePanelQuery } from "@/lib/HonchoProvider";
import { keys } from "@/lib/queryKeys";

export function useSessionList(workspaceId: string, page: number, size = 20, enabled = true) {
  return usePanelQuery({
    queryKey: keys.sessions.list(workspaceId, page, size),
    queryFn: (client) => client.sessions(workspaceId, page, size),
    enabled: !!workspaceId && enabled,
  });
}

export function useDeleteSession(workspaceId: string) {
  return useDeleteResource(workspaceId, "sessions");
}

export function useSessionSummaries(workspaceId: string, sessionId: string) {
  return usePanelQuery({
    queryKey: keys.sessions.summaries(workspaceId, sessionId),
    queryFn: (client) => client.session(workspaceId, sessionId, "compute").summaries(),
    enabled: !!workspaceId && !!sessionId,
  });
}

export function useMessageList(workspaceId: string, sessionId: string, page: number, size = 50) {
  return usePanelQuery({
    queryKey: keys.sessions.messages(workspaceId, sessionId, page, size),
    queryFn: (client) =>
      client.session(workspaceId, sessionId).messages({ page, size, reverse: true }),
    enabled: !!workspaceId && !!sessionId,
  });
}
