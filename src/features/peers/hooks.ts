import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useHoncho, usePanelQuery } from "@/lib/HonchoProvider";
import { keys, type RepresentationOptions } from "@/lib/queryKeys";

export function useScopeList(wid: string, page: number, enabled: boolean, size = 20) {
  return usePanelQuery({
    queryKey: keys.scopes.list(wid, page, size),
    queryFn: (client) => client.scopes(wid, page, size),
    enabled: !!wid && enabled,
  });
}
export function useScope(wid: string, name: string) {
  return usePanelQuery({
    queryKey: keys.scopes.detail(wid, name),
    queryFn: (client) => client.scope(wid, name),
    enabled: !!wid && !!name,
  });
}
export function useScopeSessions(wid: string, name: string, page: number, size = 20) {
  return usePanelQuery({
    queryKey: keys.scopes.sessions(wid, name, page, size),
    queryFn: (client) => client.scopeSessions(wid, name, page, size),
    enabled: !!wid && !!name,
  });
}
export function useScopeStatus(wid: string, name: string) {
  return usePanelQuery({
    queryKey: keys.scopes.status(wid, name),
    queryFn: (client) => client.scopeStatus(wid, name),
    enabled: !!wid && !!name,
  });
}

export function usePeerList(workspaceId: string, page: number, size = 20) {
  return usePanelQuery({
    queryKey: keys.peers.list(workspaceId, page, size),
    queryFn: (client) => client.peers(workspaceId, page, size),
    enabled: !!workspaceId,
  });
}

export function usePeerDetail(workspaceId: string, peerId: string) {
  return usePanelQuery({
    queryKey: keys.peers.detail(workspaceId, peerId),
    queryFn: (client) => client.peerDetail(workspaceId, peerId),
    enabled: !!workspaceId && !!peerId,
  });
}

export function usePeerCard(workspaceId: string, peerId: string) {
  return usePanelQuery({
    queryKey: keys.peers.card(workspaceId, peerId),
    queryFn: async (client) => {
      const peer = client.peer(workspaceId, peerId);
      return peer.getCard();
    },
    enabled: !!workspaceId && !!peerId,
  });
}

export function usePeerRepr(workspaceId: string, peerId: string, opts?: RepresentationOptions) {
  return usePanelQuery({
    queryKey: keys.peers.representation(workspaceId, peerId, opts),
    queryFn: async (client) => {
      const peer = client.peer(workspaceId, peerId, "compute");
      return peer.representation({
        session: opts?.sessionId,
        includeMostFrequent: opts?.includeMostFrequent ?? true,
        maxConclusions: opts?.maxConclusions ?? 20,
      });
    },
    enabled: !!workspaceId && !!peerId,
  });
}

export function usePeerChat(workspaceId: string, peerId: string) {
  const queryClient = useQueryClient();

  const client = useHoncho();
  return useMutation({
    mutationFn: async ({
      query,
      sessionId,
      reasoningLevel,
    }: {
      query: string;
      sessionId?: string;
      reasoningLevel?: string;
    }) => {
      const peer = client.peer(workspaceId, peerId, "chat");
      return peer.chat(query, {
        session: sessionId,
        reasoningLevel: reasoningLevel ?? "low",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.peers.detail(workspaceId, peerId) });
      queryClient.invalidateQueries({ queryKey: keys.queue(workspaceId) });
    },
  });
}
