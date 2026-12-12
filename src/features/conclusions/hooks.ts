import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { syncDeletion } from "@/lib/deletion";
import { useHoncho, usePanelQuery } from "@/lib/HonchoProvider";
import { getErrorMessage } from "@/lib/utils";

export function useConclusionList(workspaceId: string, page: number, size = 20) {
  return usePanelQuery({
    queryKey: ["workspaces", workspaceId, "conclusions", { page, size }],
    queryFn: async (client) => {
      const result = await client.conclusions(workspaceId).list({ page, size, filters: {} });
      // Store plain page data so local updates preserve the SDK's computed fields.
      return {
        items: result.items,
        page: result.page,
        size: result.size,
        total: result.total,
        pages: result.pages,
      };
    },
    enabled: !!workspaceId,
  });
}

export function useConclusionSearch(workspaceId: string) {
  const client = useHoncho();
  return useMutation({
    // Semantic search requires an observer/observed scope server-side.
    mutationFn: async ({
      query,
      topK = 10,
      observerId,
      observedId,
    }: {
      query: string;
      topK?: number;
      observerId: string;
      observedId: string;
    }) => {
      return client.conclusionView(workspaceId, observerId, observedId).query(query, topK);
    },
  });
}

export function useDeleteConclusion(workspaceId: string) {
  const queryClient = useQueryClient();

  const client = useHoncho();
  return useMutation({
    mutationFn: (conclusionId: string) => client.deleteConclusion(workspaceId, conclusionId),
    onSuccess: async (_, conclusionId) => {
      await syncDeletion(queryClient, workspaceId, "conclusions", conclusionId);
      toast.success(i18n.t("conclusions:deleted"));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
