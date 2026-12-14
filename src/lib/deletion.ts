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

export function useBatchDeleteResources(workspaceId: string, resource: Resource) {
  const cache = useQueryClient();
  const client = useHoncho();
  return useMutation({
    mutationFn: async (ids: string[]): Promise<BatchDeleteResult> => {
      const uniqueIds = Array.from(new Set(ids));
      const results = await Promise.allSettled(
        uniqueIds.map(async (id) => {
          if (resource === "sessions") {
            await client.session(workspaceId, id, "write").delete();
          } else {
            await client.deleteConclusion(workspaceId, id);
          }
          return id;
        }),
      );
      const deleted: string[] = [];
      const failed: string[] = [];
      let firstError: unknown = null;
      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          deleted.push(result.value);
        } else {
          failed.push(uniqueIds[index]);
          if (firstError === null) firstError = result.reason;
        }
      });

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
      } else if (firstError !== null) {
        toast.error(getErrorMessage(firstError));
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
  const root = ["workspaces", workspaceId, resource];
  // List keys end in { page, size }; session detail keys use a string ID instead.
  const lists = { queryKey: [...root, {}] };
  // A read started before DELETE must not overwrite the confirmed change.
  await cache.cancelQueries(lists);
  // The detail view can still be mounted until navigation after this mutation.
  // Removing its queries cancels outstanding reads without refetching deleted data.
  for (const id of idSet) cache.removeQueries({ queryKey: [...root, id] });

  cache.setQueriesData<ListPage>(lists, (page) => {
    if (!page) return;
    const items = page.items.filter((row) => !idSet.has(row.id));
    // Total is shared across pages, even when none of these rows were on this page.
    const total = Math.max(items.length, page.total - idSet.size);
    return { ...page, items, total, pages: Math.ceil(total / page.size) };
  });
  const refreshes = [cache.invalidateQueries(lists)];
  if (resource === "sessions") {
    refreshes.push(cache.invalidateQueries({ queryKey: ["workspaces", workspaceId, "scopes"] }));
  }
  await Promise.all(refreshes);
}
