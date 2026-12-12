import type { ReactNode } from "react";

interface ChatMessageProps {
  sender: ReactNode;
  outgoing?: boolean;
  content: string;
  timestamp?: string;
}

export function ChatMessage({ sender, outgoing, content, timestamp }: ChatMessageProps) {
  return (
    <div className={`flex ${outgoing ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[70%] rounded-[var(--radius-md)] px-3.5 py-2.5 ${
          outgoing ? "bg-[var(--color-primary-light)]" : "bg-[var(--color-bg-muted)]"
        }`}
      >
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="break-all text-xs font-semibold text-[var(--color-text-primary)]">
            {sender}
          </span>
          {timestamp && (
            <span className="text-[11px] text-[var(--color-text-muted)]">{timestamp}</span>
          )}
        </div>
        <p className="text-sm text-[var(--color-text-primary)] whitespace-pre-wrap [overflow-wrap:anywhere]">
          {content}
        </p>
      </div>
    </div>
  );
}
