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
        className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--color-primary-border)] bg-[var(--color-primary-light)] px-4 py-2.5"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-6 items-center rounded-full bg-[var(--color-primary)] px-2.5 text-xs font-semibold tabular-nums text-white">
            {t("selection.selected", { count })}
          </span>
          <button
            type="button"
            disabled={deleteAction?.pending}
            onClick={onClear}
            className="text-[13px] font-medium text-[var(--color-primary)] hover:underline disabled:opacity-50"
          >
            {t("selection.clear")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onCopy && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleteAction?.pending}
              onClick={() => void handleCopy()}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? t("button.copied") : (copyLabel ?? t("selection.copyIds"))}
            </Button>
          )}
          {deleteAction && (
            <Button
              ref={deleteTrigger}
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleteAction.pending}
              onClick={() => setConfirmOpen(true)}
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
              <div className="flex items-start gap-3.5 text-left">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-destructive-border)] bg-[var(--color-destructive-soft)]">
                  <AlertTriangle className="h-[18px] w-[18px] text-[var(--color-destructive)]" />
                </div>
                <div className="min-w-0">
                  <DialogTitle>{deleteAction.title}</DialogTitle>
                  <DialogDescription className="mt-1.5 leading-relaxed">
                    {deleteAction.description}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                {t("button.cancel")}
              </Button>
              <Button
                variant="destructive"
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
