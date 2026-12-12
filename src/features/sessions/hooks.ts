import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { syncDeletion } from "@/lib/deletion";
import { useHoncho, usePanelQuery } from "@/lib/HonchoProvider";
import { getErrorMessage } from "@/lib/utils";

export function useSessionList(workspaceId: string, page: number, size = 20) {
  return usePanelQuery({
    queryKey: ["workspaces", workspaceId, "sessions", { page, size }],
    queryFn: (client) => client.sessions(workspaceId, page, size),
    enabled: !!workspaceId,
  });
}

export function useDeleteSession(workspaceId: string) {
  const queryClient = useQueryClient();

  const client = useHoncho();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const session = client.session(workspaceId, sessionId, "write");
      return session.delete();
    },
    onSuccess: async (_, sessionId) => {
      await syncDeletion(queryClient, workspaceId, "sessions", sessionId);
      toast.success(i18n.t("sessions:deleted"));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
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
    queryFn: async (client) => {
      const session = client.session(workspaceId, sessionId);
      return session.messages({ page, size, reverse: true });
    },
    enabled: !!workspaceId && !!sessionId,
  });
}

export function useSendMessage(workspaceId: string, sessionId: string) {
  const queryClient = useQueryClient();

  const client = useHoncho();
  return useMutation({
    mutationFn: async (input: { peerId: string; content: string }) => {
      const session = client.session(workspaceId, sessionId, "write");
      return session.addMessages([input]);
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "sessions", sessionId, "messages"],
      });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "sessions", sessionId, "summaries"],
      });
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "queue"] });
    },
  });
}
