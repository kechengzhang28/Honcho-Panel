import { NotFoundError } from "@honcho-ai/sdk";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronsRight,
  FileQuestion,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { BackLink } from "@/components/shared/BackLink";
import { ChatMessage } from "@/components/shared/ChatMessage";
import { CopyButton } from "@/components/shared/CopyButton";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { MessageSkeleton, TextSkeleton } from "@/components/shared/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBrowseParams, usePageBounds, useResourceLink } from "@/lib/navigation";
import { keys } from "@/lib/queryKeys";
import { cn } from "@/lib/utils";
import { useDeleteSession, useMessageList, useSessionSummaries } from "./hooks";

type SessionProps = { wid: string; sid: string };

interface CachedSessionItem {
  id: string;
  createdAt?: string;
  isActive?: boolean;
}

function useCachedSessionMeta(wid: string, sid: string): CachedSessionItem | undefined {
  const queryClient = useQueryClient();
  const entries = queryClient.getQueriesData<{ items?: CachedSessionItem[] }>({
    queryKey: keys.sessions.lists(wid),
  });
  for (const [, page] of entries) {
    const match = page?.items?.find((item) => item.id === sid);
    if (match) return match;
  }
  return undefined;
}

export function SessionViewPage() {
  const { wid = "default", sid = "" } = useParams();
  return <SessionView key={JSON.stringify([wid, sid])} wid={wid} sid={sid} />;
}

function SessionView({ wid, sid }: SessionProps) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("sessions");
  const { t: tc } = useTranslation("common");
  const deleteMutation = useDeleteSession(wid);
  const cachedMeta = useCachedSessionMeta(wid, sid);
  const { page, setPage } = useBrowseParams();
  const link = useResourceLink();
  const top = useRef<HTMLDivElement>(null);
  const { data, isLoading, isFetching, blockingError, error, refetch } = useMessageList(
    wid,
    sid,
    page,
  );
  usePageBounds(page, data?.pages);
  const missing = error instanceof NotFoundError;
  const changePage = (next: number) => {
    top.current?.scrollIntoView?.({ block: "start" });
    setPage(next, true);
  };
  // The server pages backwards from the latest message. Preserve its tie order.
  const messages = data?.items.slice().reverse() ?? [];
  const end = data ? data.total - (page - 1) * data.size : 0;
  const countLabel =
    data?.totalKind === "exact"
      ? data.pages > 1 && messages.length > 0
        ? t("range", { start: end - messages.length + 1, end, total: data.total })
        : t("info.messages", { count: data.total })
      : null;
  const hasPagination = page > 1 || Boolean(data?.hasNextPage);

  return (
    <div className="space-y-5">
      <BackLink href={`/workspaces/${encodeURIComponent(wid)}?tab=sessions`}>
        {t("backToList")}
      </BackLink>

      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border-light)] pb-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-all font-mono text-[20px] sm:text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[var(--color-text-primary)]">
              {sid}
            </h1>
            <CopyButton value={sid} />
            {cachedMeta && (
              <Badge variant={cachedMeta.isActive ? "success" : "secondary"}>
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    cachedMeta.isActive
                      ? "bg-[var(--color-success)]"
                      : "bg-[var(--color-text-subtle)]"
                  }`}
                />
                {cachedMeta.isActive ? tc("status.active") : tc("status.inactive")}
              </Badge>
            )}
          </div>
          {(cachedMeta?.createdAt || countLabel) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[var(--color-text-muted)]">
              {cachedMeta?.createdAt && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-subtle)]" />
                  <span>{new Date(cachedMeta.createdAt).toLocaleString(i18n.language)}</span>
                </span>
              )}
              {countLabel && (
                <span
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 tabular-nums text-[var(--color-text-secondary)]"
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-subtle)]" />
                  <span>{countLabel}</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={tc("button.refresh")}
            title={tc("button.refresh")}
            disabled={isFetching}
            onClick={() => void refetch()}
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
            <span>{tc("button.refresh")}</span>
          </Button>
          <DeleteButton
            title={t("deleteConfirmTitle")}
            description={t("deleteConfirmDesc", { id: sid })}
            disabled={deleteMutation.isPending}
            loading={deleteMutation.isPending}
            showLabel
            onConfirm={() =>
              deleteMutation.mutate(sid, {
                onSuccess: () =>
                  navigate(`/workspaces/${encodeURIComponent(wid)}?tab=sessions`, {
                    replace: true,
                  }),
              })
            }
          />
        </div>
      </header>

      {!missing && <Summary wid={wid} sid={sid} />}

      <div ref={top} className="space-y-3">
        {hasPagination && (
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-end gap-1 bg-[var(--color-bg-canvas)]/95 py-1.5 backdrop-blur-xs">
            <Button
              size="sm"
              variant="ghost"
              disabled={!data?.hasNextPage}
              onClick={() => changePage(page + 1)}
            >
              <ArrowLeft />
              {t("older")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={page === 1}
              onClick={() => changePage(page - 1)}
            >
              {t("newer")}
              <ArrowRight />
            </Button>
            {page > 1 && (
              <Button size="sm" variant="ghost" onClick={() => changePage(1)}>
                {t("latest")}
                <ChevronsRight />
              </Button>
            )}
          </div>
        )}
        {isLoading ? (
          <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] p-5">
            <MessageSkeleton count={5} />
          </div>
        ) : blockingError ? (
          <ErrorState
            icon={FileQuestion}
            title={missing ? t("notFound") : undefined}
            description={missing ? t("notFoundDesc") : undefined}
            error={error}
            onRetry={() => refetch()}
          />
        ) : messages.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={t("noMessages")}
            description={t("noMessagesDesc")}
          />
        ) : (
          <div className="space-y-2.5">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                variant="transcript"
                sender={
                  msg.peerId ? (
                    <Link
                      {...link("peers", msg.peerId)}
                      className="text-[var(--color-primary)] hover:underline"
                    >
                      {msg.peerId}
                    </Link>
                  ) : (
                    t("info.unknownPeer")
                  )
                }
                timestamp={
                  msg.createdAt ? new Date(msg.createdAt).toLocaleString(i18n.language) : undefined
                }
                content={msg.content}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Summary({ wid, sid }: SessionProps) {
  const { t } = useTranslation("sessions");
  const { data, isLoading, blockingError, error, refetch } = useSessionSummaries(wid, sid);
  if (isLoading)
    return (
      <Card>
        <CardContent className="p-5">
          <TextSkeleton lines={2} />
        </CardContent>
      </Card>
    );
  if (blockingError) {
    return <ErrorState title={t("summaryFailed")} error={error} onRetry={() => refetch()} />;
  }
  const short = data?.shortSummary?.content;
  const long = data?.longSummary?.content;
  if (!short && !long) return null;
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-[var(--color-border-light)] py-3.5">
        <CardTitle className="text-sm">{t("summary")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5 pt-4 text-sm leading-relaxed text-[var(--color-text-primary)] [overflow-wrap:anywhere]">
        <p className="whitespace-pre-wrap">{short || long}</p>
        {short && long && short !== long && (
          <details className="group">
            <summary className="cursor-pointer text-[13px] font-medium text-[var(--color-primary)] hover:underline">
              {t("longSummary")}
            </summary>
            <p className="mt-2.5 rounded-[var(--radius-sm)] bg-[var(--color-bg-canvas)] p-3.5 whitespace-pre-wrap text-[var(--color-text-primary)]">
              {long}
            </p>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
