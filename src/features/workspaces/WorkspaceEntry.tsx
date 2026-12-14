import { Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { useWorkspaceNavigation } from "./hooks";

export function WorkspaceEntry() {
  const { t } = useTranslation("common");
  const { query, selected } = useWorkspaceNavigation();
  if (query.isPending)
    return (
      <div className="flex items-center justify-center py-20">
        <p role="status" className="text-sm text-[var(--color-text-secondary)]">
          {t("status.loading")}
        </p>
      </div>
    );
  if (selected)
    return <Navigate to={`/workspaces/${encodeURIComponent(selected)}?tab=overview`} replace />;

  return (
    <div className="mx-auto max-w-lg space-y-4 py-12 text-center">
      {query.blockingError ? (
        <ErrorState
          title={t("error.workspaces")}
          error={query.error}
          onRetry={() => query.refetch()}
        />
      ) : (
        <EmptyState
          icon={Layers}
          title={t("empty.noWorkspaces")}
          description={t("empty.workspaceHint")}
          action={{ label: t("button.retry"), onClick: () => query.refetch() }}
        />
      )}
      <Link
        className="inline-flex items-center text-sm font-medium text-[var(--color-primary)] underline-offset-4 hover:underline"
        to="/settings"
      >
        {t("sidebar.settings")}
      </Link>
    </div>
  );
}
