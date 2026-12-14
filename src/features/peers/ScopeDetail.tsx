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
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6">
          <TextSkeleton lines={4} />
        </div>
      ) : blockingError || !data ? (
        <ErrorState title={t("scope.loadFailed")} error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-center flex-wrap gap-2">
                <Folder className="size-4 text-[var(--color-primary)]" />
                <h1 className="font-mono text-[20px] font-semibold tracking-[-0.02em] break-all text-[var(--color-text-primary)]">
                  {data.name}
                </h1>
                <Badge>{t("scope.label")}</Badge>
              </div>
              <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
                <code className="break-all font-mono text-xs text-[var(--color-text-muted)]">
                  scope.{name}
                </code>
                <CopyButton value={`scope.${name}`} />
              </div>
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                {t("scope.description")}
              </p>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-[var(--color-text-muted)]">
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
                  <pre className="mt-2 max-h-64 overflow-auto rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg-canvas)] p-3 font-mono text-xs text-[var(--color-text-primary)]">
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
    <Card className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-[var(--color-border-light)] py-3.5">
        <CardTitle className="text-sm">
          {t("scope.members")} {members.data?.total}
        </CardTitle>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
            {t("scope.backfill")}
          </span>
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
      <CardContent className="p-0">
        {status.isLoading && !members.isLoading && (
          <div className="px-5 pt-4">
            <SlowRequestNotice />
          </div>
        )}
        {status.blockingError && (
          <div className="px-5 pt-4">
            <ErrorState
              title={t("scope.statusFailed")}
              error={status.error}
              onRetry={() => status.refetch()}
            />
          </div>
        )}
        {members.isLoading ? (
          <div className="p-5">
            <TableRowSkeleton />
          </div>
        ) : members.blockingError ? (
          <div className="p-5">
            <ErrorState error={members.error} onRetry={() => members.refetch()} />
          </div>
        ) : !members.data?.items.length ? (
          <div className="p-5">
            <EmptyState
              icon={Calendar}
              title={t("scope.empty")}
              description={t("scope.description")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-border-light)]">
            {members.data.items.map((id) => {
              const job = jobs.get(id);
              const dotClass =
                job?.state === "completed"
                  ? "bg-[var(--color-success)]"
                  : job?.state === "failed"
                    ? "bg-[var(--color-destructive)]"
                    : job
                      ? "bg-[var(--color-warning)]"
                      : "bg-[var(--color-border-strong)]";
              return (
                <li
                  key={id}
                  className="group relative flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-[var(--color-bg-canvas)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                    />
                    <Link
                      {...link("sessions", id)}
                      title={id}
                      className="truncate font-mono text-[13px] font-medium text-[var(--color-text-primary)] after:absolute after:inset-0 group-hover:text-[var(--color-primary)]"
                    >
                      {id}
                    </Link>
                  </div>
                  <div className="flex items-center gap-2">
                    {status.isLoading ? (
                      <Skeleton className="h-5 w-24 rounded-[var(--radius-xs)]" />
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
                        <span className="font-mono text-xs text-[var(--color-text-muted)]">
                          {t("scope.noJob")}
                        </span>
                      ))
                    )}
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-primary)]" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {(members.data?.pages ?? 0) > 1 && (
          <div className="border-t border-[var(--color-border-light)] px-5 py-3">
            <ListPagination
              page={page}
              pages={members.data?.pages}
              onChange={(p) => setPage(p, true)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
