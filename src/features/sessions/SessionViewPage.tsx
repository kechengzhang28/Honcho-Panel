import { NotFoundError } from "@honcho-ai/sdk";
import { ArrowLeft, ArrowRight, FileQuestion, MessageSquare } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { BackLink } from "@/components/shared/BackLink";
import { ChatMessage } from "@/components/shared/ChatMessage";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { MessageSkeleton, TextSkeleton } from "@/components/shared/Skeletons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBrowseParams, usePageBounds, useResourceLink } from "@/lib/navigation";
import { useMessageList, useSessionSummaries } from "./hooks";

type SessionProps = { wid: string; sid: string };

export function SessionViewPage() {
  const { wid = "default", sid = "" } = useParams();
  const { t } = useTranslation("sessions");
  return (
    <div className="space-y-4">
      <BackLink href={`/workspaces/${encodeURIComponent(wid)}?tab=sessions`}>
        {t("backToList")}
      </BackLink>
      <h1 className="break-all text-2xl font-semibold text-[var(--color-text-primary)]">{sid}</h1>
      <History key={JSON.stringify([wid, sid])} wid={wid} sid={sid} />
    </div>
  );
}

function Summary({ wid, sid }: SessionProps) {
  const { t } = useTranslation("sessions");
  const { data, isLoading, blockingError, error, refetch } = useSessionSummaries(wid, sid);
  if (isLoading) return <TextSkeleton lines={2} />;
  if (blockingError) {
    return <ErrorState title={t("summaryFailed")} error={error} onRetry={() => refetch()} />;
  }
  const short = data?.shortSummary?.content;
  const long = data?.longSummary?.content;
  if (!short && !long) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("summary")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-[var(--color-text-secondary)] [overflow-wrap:anywhere]">
        <p className="whitespace-pre-wrap">{short || long}</p>
        {short && long && short !== long && (
          <details>
            <summary className="cursor-pointer">{t("longSummary")}</summary>
            <p className="mt-2 whitespace-pre-wrap">{long}</p>
          </details>
        )}
      </CardContent>
    </Card>
  );
}

function History({ wid, sid }: SessionProps) {
  const { t, i18n } = useTranslation("sessions");
  const { page, setPage } = useBrowseParams();
  const link = useResourceLink();
  const top = useRef<HTMLDivElement>(null);
  const { data, isLoading, blockingError, error, refetch } = useMessageList(wid, sid, page);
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
      <div ref={top} className="space-y-3">
        {(data || page > 1) && (
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-[var(--color-bg)] py-2 text-sm text-[var(--color-text-secondary)]">
            <span aria-live="polite">
              {data?.totalKind === "exact" &&
                (data.pages > 1 && messages.length > 0
                  ? t("range", { start: end - messages.length + 1, end, total: data.total })
                  : t("info.messages", { count: data.total }))}
            </span>
            {(page > 1 || data?.hasNextPage) && (
              <div className="flex gap-2">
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
              </div>
            )}
          </div>
        )}
        {isLoading ? (
          <MessageSkeleton count={5} />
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
          messages.map((msg) => (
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
          ))
        )}
      </div>
    </>
  );
}
