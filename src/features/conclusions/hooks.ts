import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { useHoncho } from "@/lib/HonchoProvider";
import { getErrorMessage } from "@/lib/utils";

export function useConclusionList(workspaceId: string, page: number, size = 20) {
  const client = useHoncho();
  return useQuery({
    queryKey: ["workspaces", workspaceId, "conclusions", { page, size }],
    queryFn: () => client.conclusions(workspaceId).list({ page, size, filters: {} }),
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "conclusions"] });
      toast.success(i18n.t("conclusions:deleted"));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
