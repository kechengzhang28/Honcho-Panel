import { ConclusionsPage } from "@/features/conclusions/ConclusionsPage";
import { PeerListPage } from "@/features/peers/PeerListPage";
import { SessionListPage } from "@/features/sessions/SessionListPage";
import { OverviewPage } from "@/features/workspaces/OverviewPage";
import { useWorkspaceTab } from "@/lib/navigation";

export function WorkspacePage() {
  const tab = useWorkspaceTab();
  switch (tab) {
    case "overview":
      return <OverviewPage />;
    case "peers":
      return <PeerListPage />;
    case "sessions":
      return <SessionListPage />;
    case "conclusions":
      return <ConclusionsPage />;
  }
}
