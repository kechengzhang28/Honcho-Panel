import { Calendar, ChevronRight, Folder, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { BackLink } from "@/components/shared/BackLink";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { ListPagination } from "@/components/shared/ListPagination";
import { SlowRequestNotice, TableRowSkeleton, TextSkeleton } from "@/components/shared/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBrowseParams, usePageBounds, useResourceLink } from "@/lib/navigation";
import { cn } from "@/lib/utils";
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
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 shadow-[var(--shadow-card)]">
          <TextSkeleton lines={4} />
        </div>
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
                <code className="break-all font-mono text-[13px]">scope.{name}</code>
                <CopyButton value={`scope.${name}`} />
              </div>
              <p className="text-sm text-[var(--color-text-secondary)]">{t("scope.description")}</p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-[var(--color-text-secondary)]">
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
                  <summary className="cursor-pointer font-medium text-[var(--color-text-primary)]">
                    {t("scope.metadata")}
                  </summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-[var(--radius-sm)] border border-[var(--color-border-light)] bg-[var(--color-bg-canvas)] p-3 font-mono text-xs text-[var(--color-text-primary)]">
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
  const { t: tc } = useTranslation("common");
  const { page, setPage } = useBrowseParams();
  const link = useResourceLink();
  const members = useScopeSessions(wid, name, page);
  const status = useScopeStatus(wid, name);
  const jobs = new Map(Object.entries(status.data ?? {}));
  usePageBounds(page, members.data?.pages);

  const isRefreshing = members.isFetching || status.isFetching;

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-[var(--color-border-light)] py-4">
        <CardTitle>
          {t("scope.members")} {members.data?.total}
        </CardTitle>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--color-text-secondary)]">{t("scope.backfill")}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={tc("button.refresh")}
            title={tc("button.refresh")}
            disabled={isRefreshing}
            onClick={() => {
              void members.refetch();
              void status.refetch();
            }}
            className="h-7 w-7 text-[var(--color-text-muted)]"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {status.isLoading && !members.isLoading && (
          <div className="pb-2">
            <SlowRequestNotice />
          </div>
        )}
        {status.blockingError && (
          <div className="pb-3">
            <ErrorState
              title={t("scope.statusFailed")}
              error={status.error}
              onRetry={() => status.refetch()}
            />
          </div>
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
                    className="inline-flex items-center gap-1 font-mono text-[13px] break-all text-[var(--color-primary)] hover:underline"
                  >
                    {id}
                    <ChevronRight className="size-4 shrink-0" />
                  </Link>
                  {status.isLoading ? (
                    <Skeleton className="h-5 w-24 rounded-full" />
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
