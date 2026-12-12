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
  Sparkles,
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
    queryKey: ["workspaces", wid, "sessions", {}],
  });
  for (const [, page] of entries) {
    const match = page?.items?.find((item) => item.id === sid);
    if (match) return match;
  }
  return undefined;
}

export function SessionViewPage() {
  const { wid = "default", sid = "" } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("sessions");
  const { t: tc } = useTranslation("common");
  const deleteMutation = useDeleteSession(wid);
  const cachedMeta = useCachedSessionMeta(wid, sid);

  return (
    <div className="space-y-5">
      <BackLink href={`/workspaces/${encodeURIComponent(wid)}?tab=sessions`}>
        {t("backToList")}
      </BackLink>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-all font-mono text-2xl font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]">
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
          {cachedMeta?.createdAt && (
            <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
              <CalendarDays className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
              <span>{new Date(cachedMeta.createdAt).toLocaleString(i18n.language)}</span>
            </div>
          )}
        </div>
        <DeleteButton
          title={t("deleteConfirmTitle")}
          description={t("deleteConfirmDesc", { id: sid })}
          disabled={deleteMutation.isPending}
          loading={deleteMutation.isPending}
          showLabel
          onConfirm={() =>
            deleteMutation.mutate(sid, {
              onSuccess: () =>
                navigate(`/workspaces/${encodeURIComponent(wid)}?tab=sessions`, { replace: true }),
            })
          }
        />
      </div>
      <History key={JSON.stringify([wid, sid])} wid={wid} sid={sid} />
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
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
          {t("summary")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5 text-sm leading-relaxed text-[var(--color-text-secondary)] [overflow-wrap:anywhere]">
        <p className="whitespace-pre-wrap">{short || long}</p>
        {short && long && short !== long && (
          <details className="group">
            <summary className="cursor-pointer text-[13px] font-medium text-[var(--color-primary)] hover:underline">
              {t("longSummary")}
            </summary>
            <p className="mt-2.5 rounded-[var(--radius-sm)] border border-[var(--color-border-light)] bg-[var(--color-bg-canvas)] p-3.5 whitespace-pre-wrap text-[var(--color-text-primary)]">
              {long}
            </p>
          </details>
        )}
      </CardContent>
    </Card>
  );
}

function History({ wid, sid }: SessionProps) {
  const { t, i18n } = useTranslation("sessions");
  const { t: tc } = useTranslation("common");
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

  return (
    <>
      {!missing && <Summary wid={wid} sid={sid} />}
      <div ref={top} className="space-y-3.5">
        {(data || page > 1) && (
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)]/95 px-4 py-2.5 text-[13px] text-[var(--color-text-secondary)] shadow-[var(--shadow-card)] backdrop-blur-sm">
            <span aria-live="polite" className="tabular-nums font-medium">
              {data?.totalKind === "exact" &&
                (data.pages > 1 && messages.length > 0
                  ? t("range", { start: end - messages.length + 1, end, total: data.total })
                  : t("info.messages", { count: data.total }))}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(page > 1 || data?.hasNextPage) && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!data?.hasNextPage}
                    onClick={() => changePage(page + 1)}
                  >
                    <ArrowLeft />
                    {t("older")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => changePage(page - 1)}
                  >
                    {t("newer")}
                    <ArrowRight />
                  </Button>
                  {page > 1 && (
                    <Button size="sm" variant="outline" onClick={() => changePage(1)}>
                      {t("latest")}
                      <ChevronsRight />
                    </Button>
                  )}
                </>
              )}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={tc("button.refresh")}
                title={tc("button.refresh")}
                disabled={isFetching}
                onClick={() => void refetch()}
                className="h-8 w-8 text-[var(--color-text-muted)]"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              </Button>
            </div>
          </div>
        )}
        {isLoading ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 shadow-[var(--shadow-card)]">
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
          <div className="space-y-3">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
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
    </>
  );
}
