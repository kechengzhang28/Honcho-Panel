import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useParams } from "react-router";
import { useHoncho } from "@/lib/HonchoProvider";
import { useApiAddress } from "@/lib/honcho";

export function useWorkspaceList() {
  const client = useHoncho();
  return useQuery({
    queryKey: ["workspace-list"],
    queryFn: client.workspaces,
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
  const client = useHoncho();
  return useQuery({
    queryKey: ["workspaces", workspaceId, "queue"],
    queryFn: () => client.queueStatus(workspaceId),
    enabled: !!workspaceId,
    refetchInterval: 15000,
  });
}
