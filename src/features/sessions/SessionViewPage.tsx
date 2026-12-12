import { NotFoundError } from "@honcho-ai/sdk";
import { FileQuestion, MessageSquare } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { BackLink } from "@/components/shared/BackLink";
import { ChatMessage } from "@/components/shared/ChatMessage";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { MessageSkeleton } from "@/components/shared/Skeletons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSessionContext } from "./hooks";

export function SessionViewPage() {
  const { wid = "default", sid = "" } = useParams();
  const { t, i18n } = useTranslation("sessions");

  const { data: context, isLoading, blockingError, error, refetch } = useSessionContext(wid, sid);

  if (isLoading) return <MessageSkeleton count={5} />;

  if (blockingError) {
    return (
      <ErrorState
        icon={FileQuestion}
        title={error instanceof NotFoundError ? t("notFound") : undefined}
        description={error instanceof NotFoundError ? t("notFoundDesc") : undefined}
        error={error}
        onRetry={() => refetch()}
      />
    );
  }

  const messages = context?.messages ?? [];
  const msgCount = messages.length;

  return (
    <div className="space-y-4">
      <BackLink href={`/workspaces/${wid}?tab=sessions`}>{t("backToList")}</BackLink>

      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">{sid}</h1>
        <div className="mt-2 flex items-center gap-6 text-[13px] text-[var(--color-text-secondary)]">
          <span className="flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
            {t("info.messages", { count: msgCount })}
          </span>
        </div>
      </div>

      {context?.summary && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("summary")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[var(--color-text-secondary)]">{context.summary.content}</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {messages.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={t("noMessages")}
            description={t("noMessagesDesc")}
          />
        ) : (
          messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              sender={msg.peerId || t("info.unknownPeer")}
              timestamp={
                msg.createdAt ? new Date(msg.createdAt).toLocaleString(i18n.language) : undefined
              }
              content={msg.content}
            />
          ))
        )}
      </div>
    </div>
  );
}
