import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  sender: ReactNode;
  outgoing?: boolean;
  variant?: "bubble" | "transcript";
  content: string;
  timestamp?: string;
}

export function ChatMessage({
  sender,
  outgoing,
  variant = "bubble",
  content,
  timestamp,
}: ChatMessageProps) {
  const isTranscript = variant === "transcript";
  return (
    <div className={cn("flex", !isTranscript && outgoing ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] sm:max-w-[78%] rounded-[var(--radius-md)] px-4 py-3",
          isTranscript
            ? "bg-[var(--color-bg)]"
            : outgoing
              ? "bg-[var(--color-bg-secondary)]"
              : "bg-[var(--color-bg-canvas)]",
        )}
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span
            className={cn(
              "break-all font-mono text-xs font-semibold",
              !isTranscript && outgoing
                ? "text-[var(--color-text-primary)]"
                : "text-[var(--color-primary)]",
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
