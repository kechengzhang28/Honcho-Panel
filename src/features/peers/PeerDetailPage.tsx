import {
  CalendarDays,
  Clock,
  Eraser,
  FileText,
  IdCard,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useParams, useSearchParams } from "react-router";
import { BackLink } from "@/components/shared/BackLink";
import { ChatMessage } from "@/components/shared/ChatMessage";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { SlowRequestNotice, TextSkeleton } from "@/components/shared/Skeletons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { scopeName } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { usePeerCard, usePeerChat, usePeerDetail, usePeerRepr } from "./hooks";
import { ScopeDetail } from "./ScopeDetail";

type ReasoningLevel = "low" | "medium" | "high";
type ChatEntry = { role: "user" | "assistant"; content: string };

export function PeerDetailPage() {
  const { wid = "default", pid = "" } = useParams();
  const name = scopeName(pid);
  return name ? <ScopeDetail wid={wid} name={name} /> : <RegularPeerDetail />;
}

function RegularPeerDetail() {
  const { wid = "default", pid = "" } = useParams();
  const { t } = useTranslation("peers");

  const { data: peer, isLoading, blockingError, error, refetch } = usePeerDetail(wid, pid);
  const back = (
    <BackLink href={`/workspaces/${encodeURIComponent(wid)}?tab=peers`}>{t("backToList")}</BackLink>
  );
  if (isLoading)
    return (
      <div className="space-y-4">
        {back}
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 shadow-[var(--shadow-card)]">
          <TextSkeleton lines={4} />
        </div>
      </div>
    );
  if (blockingError)
    return (
      <div className="space-y-4">
        {back}
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    );
  if (!peer)
    return (
      <div className="space-y-4">
        {back}
        <ErrorState
          title={t("notFound")}
          description={t("notFoundDesc", { id: pid })}
          onRetry={() => refetch()}
        />
      </div>
    );
  return (
    <div className="space-y-5">
      {back}

      <PeerHeader peerId={pid} createdAt={peer.createdAt} />

      <PeerTabs key={JSON.stringify([wid, pid])} workspaceId={wid} peerId={pid} />
    </div>
  );
}

function PeerTabs({ workspaceId, peerId }: { workspaceId: string; peerId: string }) {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const view = params.get("view");
  const { t } = useTranslation("peers");

  // Keep chat conversation and draft alive across tab switches within the same peer.
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatEntry[]>([]);
  const [reasoningLevel, setReasoningLevel] = useState<ReasoningLevel>("low");

  return (
    <Tabs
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
          <FileText className="h-3.5 w-3.5 mr-2" />
          {t("tabs.representation")}
        </TabsTrigger>
        <TabsTrigger value="card">
          <IdCard className="h-3.5 w-3.5 mr-2" />
          {t("tabs.card")}
        </TabsTrigger>
        <TabsTrigger value="chat">
          <MessageCircle className="h-3.5 w-3.5 mr-2" />
          {t("tabs.chat")}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="representation">
        <RepresentationTab workspaceId={workspaceId} peerId={peerId} />
      </TabsContent>
      <TabsContent value="card">
        <CardTab workspaceId={workspaceId} peerId={peerId} />
      </TabsContent>
      <TabsContent value="chat">
        <ChatTab
          workspaceId={workspaceId}
          peerId={peerId}
          input={chatInput}
          setInput={setChatInput}
          messages={chatMessages}
          setMessages={setChatMessages}
          reasoningLevel={reasoningLevel}
          setReasoningLevel={setReasoningLevel}
        />
      </TabsContent>
    </Tabs>
  );
}

function PeerHeader({ peerId, createdAt }: { peerId: string; createdAt?: string }) {
  const { t, i18n } = useTranslation("peers");
  const initials = Array.from(peerId || "?")
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-primary-border)] bg-[var(--color-primary-light)] text-base font-semibold text-[var(--color-primary)]">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="break-all font-mono text-xl font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]">
            {peerId}
          </h1>
          <CopyButton value={peerId} />
        </div>
        <div className="mt-1 flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
          {createdAt && (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
              {t("header.created", { date: new Date(createdAt).toLocaleDateString(i18n.language) })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function RepresentationTab({ workspaceId, peerId }: { workspaceId: string; peerId: string }) {
  const {
    data: repr,
    isLoading,
    isFetching,
    blockingError,
    error,
    refetch,
  } = usePeerRepr(workspaceId, peerId);
  const { t } = useTranslation("peers");
  const { t: tc } = useTranslation("common");

  if (isLoading)
    return (
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 shadow-[var(--shadow-card)]">
        <TextSkeleton lines={6} />
      </div>
    );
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
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-light)] bg-[var(--color-bg-canvas)] px-5 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" />
          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
            {t("tabs.representation")}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <CopyButton value={repr} showLabel />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={tc("button.refresh")}
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-7 px-2 text-xs text-[var(--color-text-muted)]"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>
      <div className="p-5 sm:p-6">
        <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-[var(--color-text-primary)]">
          {repr}
        </pre>
      </div>
    </div>
  );
}

function CardTab({ workspaceId, peerId }: { workspaceId: string; peerId: string }) {
  const {
    data: card,
    isLoading,
    isFetching,
    blockingError,
    error,
    refetch,
  } = usePeerCard(workspaceId, peerId);
  const { t } = useTranslation("peers");
  const { t: tc } = useTranslation("common");

  if (isLoading)
    return (
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 shadow-[var(--shadow-card)]">
        <TextSkeleton lines={5} />
      </div>
    );
  if (blockingError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!card || card.length === 0) {
    return <EmptyState icon={IdCard} title={t("card.noCard")} description={t("card.noCardDesc")} />;
  }

  return (
    <div className="space-y-2.5">
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          {tc("button.refresh")}
        </Button>
      </div>
      {card.map((item, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static list
          key={i}
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-sm leading-relaxed text-[var(--color-text-primary)] shadow-[var(--shadow-card)]"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[var(--color-primary-light)] font-mono text-[11px] font-semibold text-[var(--color-primary)]"
          >
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">{item}</span>
        </div>
      ))}
    </div>
  );
}

const reasoningLevels: {
  value: ReasoningLevel;
  key: "reasoningLow" | "reasoningMedium" | "reasoningHigh";
}[] = [
  { value: "low", key: "reasoningLow" },
  { value: "medium", key: "reasoningMedium" },
  { value: "high", key: "reasoningHigh" },
];

function ChatTab({
  workspaceId,
  peerId,
  input,
  setInput,
  messages,
  setMessages,
  reasoningLevel,
  setReasoningLevel,
}: {
  workspaceId: string;
  peerId: string;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  messages: ChatEntry[];
  setMessages: React.Dispatch<React.SetStateAction<ChatEntry[]>>;
  reasoningLevel: ReasoningLevel;
  setReasoningLevel: (level: ReasoningLevel) => void;
}) {
  const { t } = useTranslation("peers");
  const { t: tc } = useTranslation("common");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const chatMutation = usePeerChat(workspaceId, peerId);

  const messageCount = messages.length;
  useEffect(() => {
    if (messageCount > 0 || chatMutation.isPending) {
      endRef.current?.scrollIntoView?.({ block: "end" });
    }
  }, [messageCount, chatMutation.isPending]);

  const handleSend = () => {
    if (!input.trim() || chatMutation.isPending) return;
    const rawDraft = input;
    const query = rawDraft.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: query }]);

    chatMutation.mutate(
      { query, reasoningLevel },
      {
        onError() {
          setInput(rawDraft);
          setMessages((prev) => prev.slice(0, -1));
        },
        onSuccess(result) {
          if (result) setMessages((prev) => [...prev, { role: "assistant", content: result }]);
        },
        onSettled() {
          requestAnimationFrame(() => textareaRef.current?.focus());
        },
      },
    );
  };

  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-light)] bg-[var(--color-bg-canvas)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
            {t("chat.reasoning")}
          </span>
          <div className="inline-flex rounded-[7px] border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-0.5">
            {reasoningLevels.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={reasoningLevel === option.value}
                disabled={chatMutation.isPending}
                onClick={() => setReasoningLevel(option.value)}
                className={cn(
                  "rounded-[5px] px-2.5 py-0.5 text-xs font-medium transition-colors disabled:opacity-50",
                  reasoningLevel === option.value
                    ? "bg-[var(--color-bg)] text-[var(--color-text-primary)] shadow-[var(--shadow-control)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]",
                )}
              >
                {t(`chat.${option.key}`)}
              </button>
            ))}
          </div>
        </div>
        {messages.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={chatMutation.isPending}
            onClick={() => {
              chatMutation.reset();
              setMessages([]);
            }}
            className="h-7 gap-1.5 px-2.5 text-xs text-[var(--color-text-muted)]"
          >
            <Eraser className="h-3.5 w-3.5" />
            {t("chat.clear")}
          </Button>
        )}
      </div>

      <div className="space-y-4 p-5">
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

        {chatMutation.isPending && (
          <div className="flex justify-start">
            <div
              role="status"
              className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-canvas)] px-4 py-3 text-sm text-[var(--color-text-secondary)]"
            >
              <div className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-primary)]" />
                <span>{t("chat.thinking")}</span>
              </div>
              <SlowRequestNotice />
            </div>
          </div>
        )}

        {chatMutation.isError && (
          <ErrorState
            icon={Clock}
            title={tc("error.somethingWentWrong")}
            error={chatMutation.error}
          />
        )}
        <div ref={endRef} />
      </div>

      <div className="space-y-1.5 border-t border-[var(--color-border)] bg-[var(--color-bg-canvas)] p-4">
        <div className="flex items-end gap-2.5">
          <textarea
            ref={textareaRef}
            rows={1}
            className="min-h-9 max-h-36 min-w-0 flex-1 resize-y rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-text-primary)] shadow-[var(--shadow-control)] transition-colors placeholder:text-[var(--color-text-subtle)] hover:border-[var(--color-border-strong)] focus-visible:border-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/20 disabled:cursor-not-allowed disabled:opacity-50"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                e.nativeEvent.keyCode !== 229
              ) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={t("chat.placeholder")}
            disabled={chatMutation.isPending}
          />
          <Button onClick={handleSend} disabled={chatMutation.isPending || !input.trim()}>
            {chatMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {tc("button.send")}
          </Button>
        </div>
        <p className="text-[11px] text-[var(--color-text-muted)]">{t("chat.multilineHint")}</p>
      </div>
    </div>
  );
}
