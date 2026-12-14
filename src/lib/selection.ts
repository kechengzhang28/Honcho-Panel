import { useCallback, useMemo, useState } from "react";

export function usePageSelection(visibleIds: string[]) {
  const [rawSelected, setRawSelected] = useState<Set<string>>(() => new Set());

  const selectedIds = useMemo(
    () => visibleIds.filter((id) => rawSelected.has(id)),
    [visibleIds, rawSelected],
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const allSelected = visibleIds.length > 0 && selectedIds.length === visibleIds.length;
  const someSelected = selectedIds.length > 0 && !allSelected;

  const isSelected = useCallback((id: string) => selectedSet.has(id), [selectedSet]);

  const toggle = useCallback((id: string) => {
    setRawSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setRawSelected((prev) => {
      const next = new Set(prev);
      const currentlyAll = visibleIds.length > 0 && visibleIds.every((id) => prev.has(id));
      if (currentlyAll) {
        for (const id of visibleIds) next.delete(id);
      } else {
        for (const id of visibleIds) next.add(id);
      }
      return next;
    });
  }, [visibleIds]);

  const clear = useCallback(() => {
    setRawSelected(new Set());
  }, []);

  const remove = useCallback((ids: string[]) => {
    setRawSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      return next;
    });
  }, []);

  return {
    selectedIds,
    selectedCount: selectedIds.length,
    allSelected,
    someSelected,
    isSelected,
    toggle,
    toggleAll,
    clear,
    remove,
  };
}
