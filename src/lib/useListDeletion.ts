import { useState } from "react";
import { type Resource, useBatchDeleteResources, useDeleteResource } from "./deletion";
import { usePageSelection } from "./selection";

export function useListDeletion(wid: string, resource: Resource, visibleIds: string[]) {
  const selection = usePageSelection(visibleIds);
  const [completed, setCompleted] = useState(0);
  const single = useDeleteResource(wid, resource);
  const batch = useBatchDeleteResources(wid, resource, setCompleted);
  const deletingIds = new Set(batch.isPending ? batch.variables : []);
  const progress = batch.isPending ? { completed, total: deletingIds.size } : undefined;
  if (single.isPending) deletingIds.add(single.variables);

  return {
    selection,
    isMutating: single.isPending || batch.isPending,
    deletingIds,
    progress,
    deleteOne(id: string) {
      single.mutate(id, { onSuccess: () => selection.remove([id]) });
    },
    deleteSelected() {
      batch.mutate(selection.selectedIds, {
        onSuccess: ({ deleted }) => selection.remove(deleted),
      });
    },
  };
}
