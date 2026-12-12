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
        className={`max-w-[82%] sm:max-w-[72%] rounded-[var(--radius-md)] border px-4 py-3 shadow-[var(--shadow-card)] ${
          outgoing
            ? "border-[var(--color-primary-border)] bg-[var(--color-primary-light)]"
            : "border-[var(--color-border)] bg-[var(--color-bg)]"
        }`}
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span
            className={`break-all font-mono text-xs font-semibold ${
              outgoing ? "text-[var(--color-primary)]" : "text-[var(--color-text-primary)]"
            }`}
          >
            {sender}
          </span>
          {timestamp && (
            <span className="text-[11px] tabular-nums text-[var(--color-text-muted)]">
              {timestamp}
            </span>
          )}
        </div>
        <p className="text-sm leading-relaxed text-[var(--color-text-primary)] whitespace-pre-wrap [overflow-wrap:anywhere]">
          {content}
        </p>
      </div>
    </div>
  );
}
