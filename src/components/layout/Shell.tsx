import { type Query, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useParams } from "react-router";
import { isTransient } from "@/lib/HonchoProvider";
import { Sidebar } from "./Sidebar";

function failedRefresh(query: Query) {
  return query.isActive() && query.state.data !== undefined && isTransient(query.state.error);
}

function RefreshNotice() {
  const client = useQueryClient();
  const cache = client.getQueryCache();
  const { t } = useTranslation("common");
  const failed = useSyncExternalStore(cache.subscribe, () => cache.getAll().some(failedRefresh));
  if (!failed) return null;
  return (
    <div role="status" className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {t("error.refreshFailed")}
      <button
        type="button"
        className="ml-2 underline"
        onClick={() =>
          client.refetchQueries({ predicate: failedRefresh }, { cancelRefetch: false })
        }
      >
        {t("button.retry")}
      </button>
    </div>
  );
}

export function Shell() {
  const { wid } = useParams();
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto bg-[var(--color-bg)] p-6">
        <RefreshNotice />
        <Outlet key={wid} />
      </main>
    </div>
  );
}
