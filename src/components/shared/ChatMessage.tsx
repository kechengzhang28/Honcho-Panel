import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  sender: ReactNode;
  outgoing?: boolean;
  content: string;
  timestamp?: string;
}

export function ChatMessage({ sender, outgoing, content, timestamp }: ChatMessageProps) {
  return (
    <div className={cn("flex", outgoing ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] sm:max-w-[78%] rounded-[var(--radius-sm)] border px-4 py-3",
          outgoing
            ? "border-[var(--color-border)] bg-[var(--color-bg-secondary)]"
            : "border-[var(--color-border)] bg-[var(--color-bg)]",
        )}
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span
            className={cn(
              "break-all font-mono text-xs font-semibold",
              outgoing ? "text-[var(--color-text-primary)]" : "text-[var(--color-primary)]",
            )}
          >
            {sender}
          </span>
          {timestamp && (
            <span className="font-mono text-[11px] tabular-nums text-[var(--color-text-muted)]">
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
