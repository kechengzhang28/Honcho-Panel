import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DeleteButtonProps {
  title: string;
  description: string;
  disabled: boolean;
  loading?: boolean;
  showLabel?: boolean;
  onConfirm: () => void;
}

export function DeleteButton({
  title,
  description,
  disabled,
  loading = false,
  showLabel = false,
  onConfirm,
}: DeleteButtonProps) {
  const { t } = useTranslation("common");
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        ref={trigger}
        variant="ghost"
        size={showLabel ? "sm" : "icon"}
        aria-label={t("button.delete")}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={
          showLabel
            ? "text-[var(--color-destructive)] hover:bg-[var(--color-destructive-soft)] hover:text-[var(--color-destructive)]"
            : "text-[var(--color-text-muted)] hover:bg-[var(--color-destructive-soft)] hover:text-[var(--color-destructive)]"
        }
        disabled={disabled}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        {showLabel && <span>{t("button.delete")}</span>}
      </Button>
      {open && (
        <Dialog open onOpenChange={setOpen}>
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
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                {t("button.cancel")}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  setOpen(false);
                  onConfirm();
                }}
              >
                {t("button.delete")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
