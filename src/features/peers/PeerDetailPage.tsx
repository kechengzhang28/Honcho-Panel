import { CalendarDays, Clock, FileText, IdCard, Loader2, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useParams, useSearchParams } from "react-router";
import { BackLink } from "@/components/shared/BackLink";
import { ChatMessage } from "@/components/shared/ChatMessage";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { MessageSkeleton, TextSkeleton } from "@/components/shared/Skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePeerCard, usePeerChat, usePeerDetail, usePeerRepr } from "./hooks";

export function PeerDetailPage() {
  const { wid = "default", pid = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const view = params.get("view");
  const { t } = useTranslation("peers");

  const { data: peer, isLoading, blockingError, error, refetch } = usePeerDetail(wid, pid);
  const back = (
    <BackLink href={`/workspaces/${encodeURIComponent(wid)}?tab=peers`}>{t("backToList")}</BackLink>
  );
  if (isLoading)
    return (
      <>
        {back}
        <TextSkeleton lines={4} />
      </>
    );
  if (blockingError)
    return (
      <>
        {back}
        <ErrorState error={error} onRetry={() => refetch()} />
      </>
    );
  if (!peer)
    return (
      <>
        {back}
        <ErrorState
          title={t("notFound")}
          description={t("notFoundDesc", { id: pid })}
          onRetry={() => refetch()}
        />
      </>
    );
  return (
    <div className="space-y-4">
      {back}

      <PeerHeader peerId={pid} createdAt={peer.createdAt} />

      <Tabs
        key={JSON.stringify([wid, pid])}
        value={view === "chat" || view === "card" ? view : "representation"}
        onValueChange={(value) => {
          const next = new URLSearchParams(params);
          if (value === "representation") next.delete("view");
          else next.set("view", value);
          setParams(next, { replace: true, state });
        }}
      >
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="representation">
            <FileText className="h-4 w-4 mr-2" />
            {t("tabs.representation")}
          </TabsTrigger>
          <TabsTrigger value="card">
            <IdCard className="h-4 w-4 mr-2" />
            {t("tabs.card")}
          </TabsTrigger>
          <TabsTrigger value="chat">
            <MessageCircle className="h-4 w-4 mr-2" />
            {t("tabs.chat")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="representation">
          <RepresentationTab workspaceId={wid} peerId={pid} />
        </TabsContent>
        <TabsContent value="card">
          <CardTab workspaceId={wid} peerId={pid} />
        </TabsContent>
        <TabsContent value="chat">
          <ChatTab workspaceId={wid} peerId={pid} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PeerHeader({ peerId, createdAt }: { peerId: string; createdAt?: string }) {
  const { t, i18n } = useTranslation("peers");
  const initials = Array.from(peerId || "?")
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-md)] border border-[var(--color-border-light)] bg-[var(--color-bg)] p-5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-base font-semibold text-[var(--color-primary)]">
        {initials}
      </div>
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text-primary)]">{peerId}</h1>
        <div className="mt-1 flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
          {createdAt && (
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3 text-[var(--color-text-muted)]" />
              {t("header.created", { date: new Date(createdAt).toLocaleDateString(i18n.language) })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function RepresentationTab({ workspaceId, peerId }: { workspaceId: string; peerId: string }) {
  const { data: repr, isLoading, blockingError, error, refetch } = usePeerRepr(workspaceId, peerId);
  const { t } = useTranslation("peers");

  if (isLoading) return <TextSkeleton lines={6} />;
  if (blockingError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!repr) {
    return (
      <EmptyState
        icon={FileText}
        title={t("representation.noRepresentation")}
        description={t("representation.noRepresentationDesc")}
      />
    );
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border-light)] bg-[var(--color-bg)] p-6">
      <pre className="whitespace-pre-wrap font-mono text-sm text-[var(--color-text-primary)] leading-relaxed">
        {repr}
      </pre>
    </div>
  );
}

function CardTab({ workspaceId, peerId }: { workspaceId: string; peerId: string }) {
  const { data: card, isLoading, blockingError, error, refetch } = usePeerCard(workspaceId, peerId);
  const { t } = useTranslation("peers");

  if (isLoading) return <TextSkeleton lines={5} />;
  if (blockingError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!card || card.length === 0) {
    return <EmptyState icon={IdCard} title={t("card.noCard")} description={t("card.noCardDesc")} />;
  }

  return (
    <div className="space-y-2">
      {card.map((item, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static list
          key={i}
          className="rounded-[var(--radius-sm)] border border-[var(--color-border-light)] bg-[var(--color-bg)] p-4 text-sm text-[var(--color-text-primary)]"
        >
          {item}
        </div>
      ))}
    </div>
  );
}

function ChatTab({ workspaceId, peerId }: { workspaceId: string; peerId: string }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const { t } = useTranslation("peers");
  const { t: tc } = useTranslation("common");

  const chatMutation = usePeerChat(workspaceId, peerId);

  const handleSend = () => {
    if (!input.trim() || chatMutation.isPending) return;
    const query = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: query }]);

    chatMutation.mutate(
      { query },
      {
        onError() {
          setInput(input);
          setMessages((prev) => prev.slice(0, -1));
        },
        onSuccess(result) {
          if (result) setMessages((prev) => [...prev, { role: "assistant", content: result }]);
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      {messages.length === 0 && !chatMutation.isError ? (
        <EmptyState
          icon={MessageCircle}
          title={t("chat.emptyTitle")}
          description={t("chat.emptyDesc")}
        />
      ) : (
        <div className="space-y-3">
          {messages.map((msg, i) => (
            <ChatMessage
              // biome-ignore lint/suspicious/noArrayIndexKey: local chat only appends messages
              key={i}
              sender={msg.role === "user" ? t("chat.user") : t("chat.assistant")}
              outgoing={msg.role === "user"}
              content={msg.content}
            />
          ))}
        </div>
      )}

      {chatMutation.isPending && <MessageSkeleton count={3} />}

      {chatMutation.isError && (
        <ErrorState
          icon={Clock}
          title={tc("error.somethingWentWrong")}
          error={chatMutation.error}
        />
      )}

      <div className="flex gap-2">
        <Input
          className="min-w-0"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) =>
            e.key === "Enter" &&
            !e.nativeEvent.isComposing &&
            e.nativeEvent.keyCode !== 229 &&
            handleSend()
          }
          placeholder={t("chat.placeholder")}
          disabled={chatMutation.isPending}
        />
        <Button onClick={handleSend} disabled={chatMutation.isPending || !input.trim()}>
          {chatMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          {tc("button.send")}
        </Button>
      </div>
    </div>
  );
}
