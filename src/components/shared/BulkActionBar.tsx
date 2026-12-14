import { AlertTriangle, Check, Copy, Loader2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BulkDeleteConfig {
  title: string;
  description: string;
  pending: boolean;
  onConfirm: () => void;
}

interface BulkActionBarProps {
  count: number;
  onClear: () => void;
  copyLabel?: string;
  onCopy?: () => void | Promise<void>;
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
  const [copied, setCopied] = useState(false);
  const deleteTrigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  if (count <= 0) return null;

  const handleCopy = async () => {
    if (!onCopy) return;
    try {
      await onCopy();
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure in non-secure environments.
    }
  };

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
              {t("selection.deleteSelected")}
            </Button>
          )}
        </div>
      </section>

      {confirmOpen && deleteAction && (
        <Dialog open onOpenChange={setConfirmOpen}>
          <DialogContent
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              deleteTrigger.current?.focus();
            }}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--color-destructive)]" />
                <span>{deleteAction.title}</span>
              </DialogTitle>
              <DialogDescription>{deleteAction.description}</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
                {t("button.cancel")}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  setConfirmOpen(false);
                  deleteAction.onConfirm();
                }}
              >
                {t("selection.deleteCount", { count })}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
