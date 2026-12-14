import { Check, Copy, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useCopyFeedback } from "@/lib/clipboard";
import { ConfirmDialog } from "./ConfirmDialog";

interface BulkDeleteConfig {
  title: string;
  description: string;
  pending: boolean;
  progress?: { completed: number; total: number };
  onConfirm: () => void;
}

interface BulkActionBarProps {
  count: number;
  onClear: () => void;
  copyLabel?: string;
  onCopy?: () => Promise<boolean>;
  deleteAction?: BulkDeleteConfig;
}

export function BulkActionBar({
  count,
  onClear,
  copyLabel,
  onCopy,
  deleteAction,
}: BulkActionBarProps) {
  const { t } = useTranslation("common");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { copied, handleCopy } = useCopyFeedback(onCopy);
  const deleteTrigger = useRef<HTMLButtonElement>(null);

  if (count <= 0) return null;

  return (
    <>
      <section
        aria-label={t("selection.selected", { count })}
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-primary-border)] bg-[var(--color-primary-light)]/75 px-4 py-2"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs font-semibold tabular-nums text-[var(--color-primary)]">
            {t("selection.selected", { count })}
          </span>
          <span aria-hidden="true" className="h-3.5 w-px bg-[var(--color-primary-border)]" />
          <button
            type="button"
            disabled={deleteAction?.pending}
            onClick={onClear}
            className="text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)] disabled:opacity-50"
          >
            {t("selection.clear")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onCopy && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deleteAction?.pending}
              onClick={() => void handleCopy()}
              className="h-7 px-2.5 text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/10"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
              )}
              {copied ? t("button.copied") : (copyLabel ?? t("selection.copyIds"))}
            </Button>
          )}
          {deleteAction && (
            <Button
              ref={deleteTrigger}
              type="button"
              variant="ghost"
              size="sm"
              disabled={deleteAction.pending}
              onClick={() => setConfirmOpen(true)}
              className="h-7 px-2.5 text-[var(--color-destructive)] hover:bg-[var(--color-destructive-soft)] hover:text-[var(--color-destructive)]"
            >
              {deleteAction.pending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              {deleteAction.progress ? (
                <span role="status">{t("selection.deleteProgress", deleteAction.progress)}</span>
              ) : (
                t("selection.deleteSelected")
              )}
            </Button>
          )}
        </div>
      </section>

      {confirmOpen && deleteAction && (
        <ConfirmDialog
          {...deleteAction}
          trigger={deleteTrigger}
          confirmLabel={t("selection.deleteCount", { count })}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
