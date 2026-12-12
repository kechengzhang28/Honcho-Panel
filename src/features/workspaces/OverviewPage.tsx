import { Calendar, Clock, Layers, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { StatCardSkeleton, TableRowSkeleton } from "@/components/shared/Skeletons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePeerList } from "@/features/peers/hooks";
import { useSessionList } from "@/features/sessions/hooks";
import { useResourceLink } from "@/lib/navigation";
import { useQueueStatus } from "./hooks";

const recentSessionCount = 5;

export function OverviewPage() {
  const { wid = "default" } = useParams();
  const { t } = useTranslation("overview");

  const sessions = useSessionList(wid, 1, recentSessionCount);
  const queue = useQueueStatus(wid);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{t("workspace", { wid })}</p>
      </div>

      <WorkspaceStats workspaceId={wid} sessionCount={sessions.data?.total} queue={queue.data} />
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
        <RecentSessions query={sessions} />
        <QueueDetailPanel query={queue} />
      </div>
    </div>
  );
}

function WorkspaceStats({
  workspaceId,
  sessionCount,
  queue,
}: {
  workspaceId: string;
  sessionCount: number | undefined;
  queue: ReturnType<typeof useQueueStatus>["data"];
}) {
  const { data: peers, blockingError, error, refetch } = usePeerList(workspaceId, 1, 1);
  const { t } = useTranslation("overview");

  const stats = [
    {
      label: t("stats.sessions"),
      value: sessionCount ?? "—",
      desc: t("stats.sessionsDesc"),
      icon: Calendar,
    },
    {
      label: t("stats.peers"),
      value: peers?.total ?? "—",
      desc: t("stats.peersDesc"),
      icon: Users,
    },
    {
      label: t("stats.workUnits"),
      value: queue?.totalWorkUnits ?? "—",
      desc: t("stats.workUnitsDesc"),
      icon: Layers,
    },
    {
      label: t("stats.queueLength"),
      value: queue?.pendingWorkUnits ?? "—",
      desc: t("stats.queueLengthDesc"),
      icon: Clock,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {blockingError && (
        <div className="col-span-full">
          <ErrorState title={t("stats.peers")} error={error} onRetry={() => refetch()} />
        </div>
      )}
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardContent className="p-3 sm:p-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--color-text-secondary)]">
                <stat.icon className="h-4 w-4" />
                {stat.label}
              </div>
              <div className="text-[28px] font-bold text-[var(--color-text-primary)]">
                {stat.value}
              </div>
              <div className="text-[13px] text-[var(--color-text-muted)]">{stat.desc}</div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function QueueDetailPanel({ query }: { query: ReturnType<typeof useQueueStatus> }) {
  const { data: queue, isLoading, blockingError, error, refetch } = query;
  const { t } = useTranslation("overview");

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("queueStatus")}</CardTitle>
        </CardHeader>
        <CardContent>
          <StatCardSkeleton />
        </CardContent>
      </Card>
    );
  }

  if (blockingError) {
    return <ErrorState title={t("statsFailed")} error={error} onRetry={() => refetch()} />;
  }

  if (!queue) return null;

  const rows = [
    {
      label: t("queue.total"),
      value: queue.totalWorkUnits,
      color: "text-[var(--color-text-primary)]",
    },
    {
      label: t("queue.completed"),
      value: queue.completedWorkUnits,
      color: "text-[var(--color-success)]",
    },
    {
      label: t("queue.processing"),
      value: queue.inProgressWorkUnits,
      color: "text-[var(--color-warning)]",
    },
    {
      label: t("queue.pending"),
      value: queue.pendingWorkUnits,
      color: "text-[var(--color-primary)]",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("queueStatus")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-text-secondary)]">{row.label}</span>
              <span className={`text-sm font-semibold ${row.color}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentSessions({ query }: { query: ReturnType<typeof useSessionList> }) {
  const { data, isLoading, blockingError, error, refetch } = query;
  const { t, i18n } = useTranslation("overview");

  const link = useResourceLink();
  const sessions = data?.items?.slice(0, 5) ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("recentSessions")}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableRowSkeleton rows={3} />
        ) : blockingError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : sessions.length === 0 ? (
          <EmptyState icon={Calendar} title={t("noSessions")} description={t("noSessionsDesc")} />
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  {...link("sessions", s.id)}
                  className="text-sm font-mono hover:text-[var(--color-primary)]"
                >
                  {s.id}
                </Link>
                <span className="whitespace-nowrap text-sm text-[var(--color-text-muted)]">
                  {formatRelativeTime(s.createdAt, i18n.language)}
                </span>
              </div>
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
