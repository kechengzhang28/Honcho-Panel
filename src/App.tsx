import { useTranslation } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router";
import { Shell } from "./components/layout/Shell";
import { ErrorBoundary } from "./components/shared/ErrorBoundary";
import { ErrorState } from "./components/shared/ErrorState";
import { PeerDetailPage } from "./features/peers/PeerDetailPage";
import { SessionViewPage } from "./features/sessions/SessionViewPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { WorkspaceEntry } from "./features/workspaces/WorkspaceEntry";
import { WorkspacePage } from "./features/workspaces/WorkspacePage";

export default function App() {
  const { t } = useTranslation("common");
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/" element={<WorkspaceEntry />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/workspaces/:wid" element={<WorkspacePage />} />
            <Route path="/workspaces/:wid/peers/:pid" element={<PeerDetailPage />} />
            <Route path="/workspaces/:wid/sessions/:sid" element={<SessionViewPage />} />
            <Route
              path="*"
              element={
                <ErrorState title={t("error.pageNotFound")} description={t("error.invalidLink")} />
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
