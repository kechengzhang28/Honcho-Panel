import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { useHoncho } from "@/lib/HonchoProvider";
import { keys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/utils";

export type Resource = "sessions" | "conclusions";

function useDeleteRequest(workspaceId: string, resource: Resource) {
  const client = useHoncho();
  return async (id: string) => {
    if (resource === "sessions") await client.session(workspaceId, id, "write").delete();
    else await client.deleteConclusion(workspaceId, id);
  };
}

export function useDeleteResource(workspaceId: string, resource: Resource) {
  const cache = useQueryClient();
  const remove = useDeleteRequest(workspaceId, resource);
  return useMutation({
    mutationFn: remove,
    onSuccess: async (_, id) => {
      await syncDeletions(cache, workspaceId, resource, [id]);
      toast.success(i18n.t(resource === "sessions" ? "sessions:deleted" : "conclusions:deleted"));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export interface BatchDeleteResult {
  deleted: string[];
  failed: string[];
}

const maxConcurrentDeletes = 4;

export function useBatchDeleteResources(
  workspaceId: string,
  resource: Resource,
  onProgress?: (completed: number) => void,
) {
  const cache = useQueryClient();
  const remove = useDeleteRequest(workspaceId, resource);
  return useMutation({
    mutationFn: async (ids: string[]): Promise<BatchDeleteResult> => {
      const uniqueIds = [...new Set(ids)];
      const pending = uniqueIds.values();
      const errors = new Map<string, unknown>();
      let completed = 0;
      onProgress?.(completed);
      // Each worker takes the next ID as soon as its previous request settles.
      async function worker() {
        for (const id of pending) {
          try {
            await remove(id);
          } catch (error) {
            errors.set(id, error);
          }
          completed++;
          onProgress?.(completed);
        }
      }
      await Promise.all(
        Array.from({ length: Math.min(maxConcurrentDeletes, uniqueIds.length) }, worker),
      );
      const deleted = uniqueIds.filter((id) => !errors.has(id));
      const failed = uniqueIds.filter((id) => errors.has(id));
      if (deleted.length > 0) {
        await syncDeletions(cache, workspaceId, resource, deleted);
      }

      if (failed.length === 0 && deleted.length > 0) {
        toast.success(
          i18n.t(resource === "sessions" ? "sessions:batchDeleted" : "conclusions:batchDeleted", {
            count: deleted.length,
          }),
        );
      } else if (deleted.length > 0 && failed.length > 0) {
        toast.warning(
          i18n.t(
            resource === "sessions"
              ? "sessions:batchDeletePartial"
              : "conclusions:batchDeletePartial",
            { deleted: deleted.length, failed: failed.length },
          ),
        );
      } else if (failed.length) {
        toast.error(getErrorMessage(errors.get(failed[0])));
      }

      return { deleted, failed };
    },
  });
}

interface ListPage {
  items: { id: string }[];
  total: number;
  size: number;
  pages: number;
}

async function syncDeletions(
  cache: QueryClient,
  workspaceId: string,
  resource: Resource,
  ids: string[],
) {
  const idSet = new Set(ids);
  const queries = keys[resource];
  const lists = { queryKey: queries.lists(workspaceId) };
  // A read started before DELETE must not overwrite the confirmed change.
  await cache.cancelQueries(lists);
  // The detail view can still be mounted until navigation after this mutation.
  // Removing its queries cancels outstanding reads without refetching deleted data.
  for (const id of idSet) cache.removeQueries({ queryKey: queries.detail(workspaceId, id) });

  cache.setQueriesData<ListPage>(lists, (page) => {
    if (!page) return;
    const items = page.items.filter((row) => !idSet.has(row.id));
    // Total is shared across pages, even when none of these rows were on this page.
    const total = Math.max(items.length, page.total - idSet.size);
    return { ...page, items, total, pages: Math.ceil(total / page.size) };
  });
  const refreshes = [cache.invalidateQueries(lists)];
  if (resource === "sessions") {
    refreshes.push(cache.invalidateQueries({ queryKey: keys.scopes.all(workspaceId) }));
  }
  await Promise.all(refreshes);
}
