import { Calendar, ChevronRight, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { StatCardSkeleton, TableRowSkeleton } from "@/components/shared/Skeletons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePeerList } from "@/features/peers/hooks";
import { useSessionList } from "@/features/sessions/hooks";
import { useResourceLink } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { ErrorRecords } from "./ErrorRecords";
import { useQueueStatus } from "./hooks";

const recentSessionCount = 5;

export function OverviewPage() {
  const { wid = "default" } = useParams();
  const { t } = useTranslation("overview");
  const { t: tc } = useTranslation("common");

  const sessions = useSessionList(wid, 1, recentSessionCount);
  const peers = usePeerList(wid, 1, 1);
  const queue = useQueueStatus(wid);

  const isRefreshing = sessions.isFetching || peers.isFetching || queue.isFetching;
  const refreshAll = () => {
    void sessions.refetch();
    void peers.refetch();
    void queue.refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[var(--color-text-primary)]">
            {t("title")}
          </h1>
          <p className="mt-1 font-mono text-xs text-[var(--color-text-muted)]">
            {t("workspace", { wid })}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={refreshAll}
          disabled={isRefreshing}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
          {tc("button.refresh")}
        </Button>
      </div>

      <WorkspaceStats
        workspaceId={wid}
        sessionCount={sessions.data?.total}
        peersQuery={peers}
        queue={queue.data}
      />
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-5 items-start">
        <div className="min-w-0 space-y-5">
          <RecentSessions workspaceId={wid} query={sessions} />
          {queue.data && (
            <ErrorRecords key={wid} wid={wid} queue={queue.data} recent={sessions.data} />
          )}
        </div>
        <QueueDetailPanel query={queue} />
      </div>
    </div>
  );
}

function WorkspaceStats({
  workspaceId,
  sessionCount,
  peersQuery,
  queue,
}: {
  workspaceId: string;
  sessionCount: number | undefined;
  peersQuery: ReturnType<typeof usePeerList>;
  queue: ReturnType<typeof useQueueStatus>["data"];
}) {
  const { data: peers, blockingError, error, refetch } = peersQuery;
  const { t } = useTranslation("overview");
  const base = `/workspaces/${encodeURIComponent(workspaceId)}`;

  const stats = [
    {
      label: t("stats.sessions"),
      value: sessionCount ?? "—",
      desc: t("stats.sessionsDesc"),
      to: `${base}?tab=sessions`,
    },
    {
      label: t("stats.peers"),
      value: peers?.total ?? "—",
      desc: t("stats.peersDesc"),
      to: `${base}?tab=peers`,
    },
    {
      label: t("stats.workUnits"),
      value: queue?.totalWorkUnits ?? "—",
      desc: t("stats.workUnitsDesc"),
    },
    {
      label: t("stats.queueLength"),
      value: queue?.pendingWorkUnits ?? "—",
      desc: t("stats.queueLengthDesc"),
    },
  ];

  return (
    <div className="space-y-4">
      {blockingError && (
        <ErrorState title={t("stats.peers")} error={error} onRetry={() => refetch()} />
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] divide-y lg:divide-y-0 divide-x divide-[var(--color-border-light)]">
        {stats.map((stat) => (
          <WorkspaceStatCard key={stat.label} stat={stat} />
        ))}
      </div>
    </div>
  );
}

function WorkspaceStatCard({
  stat,
}: {
  stat: {
    label: string;
    value: string | number;
    desc: string;
    to?: string;
  };
}) {
  const content = (
    <div
      className={cn(
        "flex h-full flex-col justify-between gap-2 p-4 sm:p-5 transition-colors",
        stat.to && "group-hover:bg-[var(--color-bg-canvas)]",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium tracking-[0.04em] text-[var(--color-text-muted)]">
          {stat.label}
        </span>
        {stat.to && (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-primary)]" />
        )}
      </div>
      <div>
        <div className="font-mono text-[26px] font-semibold leading-tight tracking-[-0.03em] tabular-nums text-[var(--color-text-primary)]">
          {stat.value}
        </div>
        <div className="mt-1 text-xs text-[var(--color-text-muted)]">{stat.desc}</div>
      </div>
    </div>
  );

  return stat.to ? (
    <Link
      to={stat.to}
      className="group block focus-visible:outline-none focus-visible:bg-[var(--color-bg-canvas)]"
    >
      {content}
    </Link>
  ) : (
    content
  );
}

function QueueDetailPanel({ query }: { query: ReturnType<typeof useQueueStatus> }) {
  const { data: queue, isLoading, blockingError, error, refetch } = query;
  const { t } = useTranslation("overview");

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[var(--color-border-light)] py-3.5">
          <CardTitle className="text-sm">{t("queueStatus")}</CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <StatCardSkeleton />
        </CardContent>
      </Card>
    );
  }

  if (blockingError) {
    return <ErrorState title={t("statsFailed")} error={error} onRetry={() => refetch()} />;
  }

  if (!queue) return null;

  const total = Math.max(0, queue.totalWorkUnits ?? 0);
  const rows = [
    {
      label: t("queue.total"),
      value: total,
      dot: "bg-[var(--color-text-primary)]",
      color: "text-[var(--color-text-primary)]",
    },
    {
      label: t("queue.completed"),
      value: queue.completedWorkUnits,
      dot: "bg-[var(--color-success)]",
      color: "text-[var(--color-success)]",
    },
    {
      label: t("queue.processing"),
      value: queue.inProgressWorkUnits,
      dot: "bg-[var(--color-primary)]",
      color: "text-[var(--color-primary)]",
    },
    {
      label: t("queue.pending"),
      value: queue.pendingWorkUnits,
      dot: "bg-[var(--color-border-strong)]",
      color: "text-[var(--color-text-secondary)]",
    },
  ];
  if (queue.failedWorkUnits != null) {
    rows.push({
      label: t("queue.failed"),
      value: queue.failedWorkUnits,
      dot: "bg-[var(--color-destructive)]",
      color: "text-[var(--color-destructive)]",
    });
  }
  // Older servers can omit failure counts. A gap alone does not prove failure.
  const remaining = total - rows.slice(1).reduce((sum, row) => sum + row.value, 0);
  if (remaining > 0) {
    rows.push({
      label: t("queue.unclassified"),
      value: remaining,
      dot: "bg-[var(--color-text-muted)]",
      color: "text-[var(--color-text-muted)]",
    });
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-[var(--color-border-light)] py-3.5">
        <CardTitle className="text-sm">{t("queueStatus")}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="px-5 py-4 border-b border-[var(--color-border-light)]">
          <div
            aria-hidden="true"
            className="flex h-2 w-full overflow-hidden rounded-[var(--radius-xs)] bg-[var(--color-bg-muted)] gap-0.5"
          >
            {total > 0 &&
              rows
                .slice(1)
                .filter((row) => row.value > 0)
                .map((row) => (
                  <div
                    key={row.label}
                    className={`h-full transition-all ${row.dot}`}
                    style={{ width: `${(row.value / total) * 100}%` }}
                  />
                ))}
          </div>
        </div>
        <div className="divide-y divide-[var(--color-border-light)]">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-2 px-5 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${row.dot}`} />
                <span className="text-[13px] text-[var(--color-text-secondary)]">{row.label}</span>
              </div>
              <span className={`font-mono text-[13px] font-semibold tabular-nums ${row.color}`}>
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentSessions({
  workspaceId,
  query,
}: {
  workspaceId: string;
  query: ReturnType<typeof useSessionList>;
}) {
  const { data, isLoading, blockingError, error, refetch } = query;
  const { t, i18n } = useTranslation("overview");
  const { t: tc } = useTranslation("common");

  const link = useResourceLink();
  const sessions = data?.items?.slice(0, 5) ?? [];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[var(--color-border-light)] py-3.5">
        <CardTitle className="text-sm">{t("recentSessions")}</CardTitle>
        <Link
          to={`/workspaces/${encodeURIComponent(workspaceId)}?tab=sessions`}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
        >
          {tc("button.viewAll")}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-5">
            <TableRowSkeleton rows={3} />
          </div>
        ) : blockingError ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={() => refetch()} />
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Calendar} title={t("noSessions")} description={t("noSessionsDesc")} />
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-border-light)]">
            {sessions.map((s) => (
              <Link
                key={s.id}
                {...link("sessions", s.id)}
                className="group flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-[var(--color-bg-canvas)]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      s.isActive ? "bg-[var(--color-success)]" : "bg-[var(--color-border-strong)]"
                    }`}
                  />
                  <span className="truncate font-mono text-[13px] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                    {s.id}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="whitespace-nowrap font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                    {formatRelativeTime(s.createdAt, i18n.language)}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--color-text-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-primary)]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function formatRelativeTime(dateStr: string | undefined, locale: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (!Number.isFinite(date.getTime())) return "";
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  if (minutes < 1) return relative.format(0, "second");
  if (minutes < 60) return relative.format(-minutes, "minute");
  if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), "hour");
  if (minutes < 10080) return relative.format(-Math.floor(minutes / 1440), "day");
  return date.toLocaleDateString(locale);
}
