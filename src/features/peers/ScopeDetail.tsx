import { Calendar, ChevronRight, Folder } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { BackLink } from "@/components/shared/BackLink";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { ListPagination } from "@/components/shared/ListPagination";
import { TableRowSkeleton, TextSkeleton } from "@/components/shared/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBrowseParams, usePageBounds, useResourceLink } from "@/lib/navigation";
import { useScope, useScopeSessions, useScopeStatus } from "./hooks";

type Props = { wid: string; name: string };

export function ScopeDetail({ wid, name }: Props) {
  const { t, i18n } = useTranslation("peers");
  const { data, isLoading, blockingError, error, refetch } = useScope(wid, name);
  return (
    <div className="space-y-5">
      <BackLink href={`/workspaces/${encodeURIComponent(wid)}?tab=peers&scopes=1`}>
        {t("backToList")}
      </BackLink>
      {isLoading ? (
        <TextSkeleton lines={4} />
      ) : blockingError || !data ? (
        <ErrorState title={t("scope.loadFailed")} error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-center flex-wrap gap-2">
                <Folder className="size-5 text-[var(--color-primary)]" />
                <h1 className="text-xl font-semibold break-all">{data.name}</h1>
                <Badge>{t("scope.label")}</Badge>
              </div>
              <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
                <code className="break-all">scope.{name}</code>
                <CopyButton value={`scope.${name}`} />
              </div>
              <p className="text-sm text-[var(--color-text-secondary)]">{t("scope.description")}</p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <span>{t("workspace", { wid })}</span>
                {data.createdAt && (
                  <span>
                    {t("header.created", {
                      date: new Date(data.createdAt).toLocaleString(i18n.language),
                    })}
                  </span>
                )}
              </div>
              {Object.keys(data.metadata).length > 0 && (
                <details open>
                  <summary className="cursor-pointer font-medium">{t("scope.metadata")}</summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-[var(--color-bg-muted)] p-3 text-xs">
                    {JSON.stringify(data.metadata, null, 2)}
                  </pre>
                </details>
              )}
            </CardContent>
          </Card>
          <ScopeMembers wid={wid} name={name} />
        </>
      )}
    </div>
  );
}

function ScopeMembers({ wid, name }: Props) {
  const { t } = useTranslation("peers");
  const { page, setPage } = useBrowseParams();
  const link = useResourceLink();
  const members = useScopeSessions(wid, name, page);
  const status = useScopeStatus(wid, name);
  const jobs = new Map(Object.entries(status.data ?? {}));
  usePageBounds(page, members.data?.pages);
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[var(--color-border-light)]">
        <CardTitle>
          {t("scope.members")} {members.data?.total}
        </CardTitle>
        <span className="text-xs text-[var(--color-text-secondary)]">{t("scope.backfill")}</span>
      </CardHeader>
      <CardContent>
        {status.blockingError && (
          <ErrorState
            title={t("scope.statusFailed")}
            error={status.error}
            onRetry={() => status.refetch()}
          />
        )}
        {members.isLoading ? (
          <TableRowSkeleton />
        ) : members.blockingError ? (
          <ErrorState error={members.error} onRetry={() => members.refetch()} />
        ) : !members.data?.items.length ? (
          <EmptyState
            icon={Calendar}
            title={t("scope.empty")}
            description={t("scope.description")}
          />
        ) : (
          <ul className="divide-y divide-[var(--color-border-light)]">
            {members.data.items.map((id) => {
              const job = jobs.get(id);
              return (
                <li
                  key={id}
                  className="flex items-center justify-between flex-wrap gap-3 py-3 text-sm"
                >
                  <Link
                    {...link("sessions", id)}
                    className="inline-flex items-center gap-1 font-mono break-all text-[var(--color-primary)] hover:underline"
                  >
                    {id}
                    <ChevronRight className="size-4 shrink-0" />
                  </Link>
                  {status.isLoading ? (
                    <TextSkeleton lines={1} />
                  ) : (
                    status.data &&
                    (job ? (
                      <Badge
                        variant={
                          job.state === "completed"
                            ? "success"
                            : job.state === "failed"
                              ? "destructive"
                              : "warning"
                        }
                      >
                        {t(`scope.${job.state}`)}
                        {job.docs_copied != null && t("scope.copied", { total: job.docs_copied })}
                      </Badge>
                    ) : (
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {t("scope.noJob")}
                      </span>
                    ))
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <ListPagination
          page={page}
          pages={members.data?.pages}
          onChange={(p) => setPage(p, true)}
        />
      </CardContent>
    </Card>
  );
}
