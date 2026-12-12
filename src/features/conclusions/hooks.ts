import { Conclusion, type ConclusionResponse } from "@honcho-ai/sdk";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getBaseUrl } from "@/lib/honcho";
import { getErrorMessage } from "@/lib/utils";

// Conclusions are listed workspace-wide via the raw API instead of the SDK's
// peer-scoped ConclusionScope: the SDK always filters on a single
// observer/observed pair, but Honcho servers store conclusions under the
// observing peer itself (e.g. observer_id "alice"), so a fixed observer such
// as "honcho" matches nothing. Going through the raw endpoint also avoids the
// get-or-create side effect of honcho.peer(), which silently created an empty
// "honcho" peer in the workspace.

interface ConclusionListResponse {
  items: ConclusionResponse[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${getBaseUrl()}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Request failed (${res.status})${detail ? `: ${detail}` : ""}`);
  }
  return res;
}

export function useConclusionList(workspaceId: string, page: number, size = 20) {
  return useQuery({
    queryKey: ["workspaces", workspaceId, "conclusions", { page, size }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), size: String(size) });
      const res = await apiFetch(
        `/v3/workspaces/${encodeURIComponent(workspaceId)}/conclusions/list?${params}`,
        { method: "POST", body: JSON.stringify({ filters: {} }) },
      );
      const data = (await res.json()) as ConclusionListResponse;
      return {
        items: data.items.map((item) => Conclusion.fromApiResponse(item)),
        total: data.total,
        page: data.page,
        pages: data.pages,
      };
    },
    enabled: !!workspaceId,
  });
}

export function useConclusionSearch(workspaceId: string) {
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
      const res = await apiFetch(
        `/v3/workspaces/${encodeURIComponent(workspaceId)}/conclusions/query`,
        {
          method: "POST",
          body: JSON.stringify({
            query,
            top_k: topK,
            filters: { observer_id: observerId, observed_id: observedId },
          }),
        },
      );
      const data = (await res.json()) as ConclusionResponse[];
      return data.map((item) => Conclusion.fromApiResponse(item));
    },
  });
}

export function useDeleteConclusion(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conclusionId: string) => {
      await apiFetch(
        `/v3/workspaces/${encodeURIComponent(workspaceId)}/conclusions/${encodeURIComponent(conclusionId)}`,
        { method: "DELETE" },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "conclusions"] });
      toast.success("Conclusion deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
