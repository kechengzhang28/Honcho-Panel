import { useQuery } from "@tanstack/react-query";
import { useHoncho } from "@/lib/HonchoProvider";

export function useWorkspaceList() {
  const client = useHoncho();
  return useQuery({
    queryKey: ["workspace-list"],
    queryFn: client.workspaces,
    staleTime: 60000,
  });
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
