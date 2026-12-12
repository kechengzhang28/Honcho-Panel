import type { QueryClient } from "@tanstack/react-query";

interface ListPage {
  items: { id: string }[];
  total: number;
  size: number;
  pages: number;
}

export async function syncDeletion(
  cache: QueryClient,
  workspaceId: string,
  resource: "sessions" | "conclusions",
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
