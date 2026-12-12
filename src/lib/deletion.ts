import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { useHoncho } from "@/lib/HonchoProvider";
import { getErrorMessage } from "@/lib/utils";

type Resource = "sessions" | "conclusions";

export function useDeleteResource(workspaceId: string, resource: Resource) {
  const cache = useQueryClient();
  const client = useHoncho();
  return useMutation({
    mutationFn: async (id: string) => {
      if (resource === "sessions") {
        await client.session(workspaceId, id, "write").delete();
      } else {
        await client.deleteConclusion(workspaceId, id);
      }
    },
    onSuccess: async (_, id) => {
      await syncDeletion(cache, workspaceId, resource, id);
      toast.success(i18n.t(resource === "sessions" ? "sessions:deleted" : "conclusions:deleted"));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

interface ListPage {
  items: { id: string }[];
  total: number;
  size: number;
  pages: number;
}

async function syncDeletion(
  cache: QueryClient,
  workspaceId: string,
  resource: Resource,
  id: string,
) {
  const root = ["workspaces", workspaceId, resource];
  // List keys end in { page, size }; session detail keys use a string ID instead.
  const lists = { queryKey: [...root, {}] };
  const detail = { queryKey: [...root, id] };
  // A read started before DELETE must not overwrite the confirmed change.
  await cache.cancelQueries(lists);
  cache.removeQueries({ ...detail, type: "inactive" });
  const reset = cache.resetQueries(detail);

  cache.setQueriesData<ListPage>(lists, (page) => {
    if (!page) return;
    const items = page.items.filter((row) => row.id !== id);
    const total = Math.max(items.length, page.total - 1);
    return { ...page, items, total, pages: Math.ceil(total / page.size) };
  });
  await Promise.all([reset, cache.invalidateQueries(lists)]);
}
