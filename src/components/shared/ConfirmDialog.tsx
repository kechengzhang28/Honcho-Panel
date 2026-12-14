import { AlertTriangle } from "lucide-react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ConfirmSpec {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

interface ConfirmDialogProps extends ConfirmSpec {
  trigger: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  trigger,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const { t } = useTranslation("common");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--color-destructive)]" />
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("button.cancel")}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              onClose();
              onConfirm();
            }}
          >
            {confirmLabel ?? t("button.delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
