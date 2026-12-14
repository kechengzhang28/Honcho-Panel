import { useDeleteResource } from "@/lib/deletion";
import { usePanelQuery } from "@/lib/HonchoProvider";
import { keys } from "@/lib/queryKeys";

export function useConclusionList(workspaceId: string, page: number, size = 20) {
  return usePanelQuery({
    queryKey: keys.conclusions.list(workspaceId, page, size),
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

export function useDeleteConclusion(workspaceId: string) {
  return useDeleteResource(workspaceId, "conclusions");
}
