import { useEffect } from "react";
import { useParams } from "react-router";
import { usePanelQuery } from "@/lib/HonchoProvider";
import { useApiAddress } from "@/lib/honcho";

export function useWorkspaceList() {
  return usePanelQuery({
    queryKey: ["workspace-list"],
    queryFn: (client) => client.workspaces(),
    staleTime: 60000,
  });
}

export function useWorkspaceNavigation() {
  const { wid } = useParams();
  const key = `honcho_workspace:${useApiAddress()}`;
  const query = useWorkspaceList();
  const ids = query.data;
  const saved = localStorage.getItem(key);
  const selected = wid ?? (saved && ids?.includes(saved) ? saved : ids?.[0]);

  useEffect(() => {
    if (wid && ids?.includes(wid)) localStorage.setItem(key, wid);
  }, [wid, ids, key]);

  return { query, selected };
}

export function useQueueStatus(workspaceId: string) {
  return usePanelQuery({
    queryKey: ["workspaces", workspaceId, "queue"],
    queryFn: (client) => client.queueStatus(workspaceId),
    enabled: !!workspaceId,
    // Polling an unchanged queue should not rerender the whole overview.
    notifyOnChangeProps: ["data", "error", "status", "isLoading"],
    refetchInterval: 15000,
  });
}
