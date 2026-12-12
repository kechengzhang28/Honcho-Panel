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
        variant={showLabel ? "outline" : "ghost"}
        size={showLabel ? "sm" : "icon"}
        aria-label={t("button.delete")}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={
          showLabel
            ? "text-[var(--color-destructive)] border-[var(--color-destructive-border)] hover:bg-[var(--color-destructive-soft)] hover:text-[var(--color-destructive)]"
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
              <div className="flex items-start gap-3.5 text-left">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-destructive-border)] bg-[var(--color-destructive-soft)]">
                  <AlertTriangle className="h-[18px] w-[18px] text-[var(--color-destructive)]" />
                </div>
                <div className="min-w-0">
                  <DialogTitle>{title}</DialogTitle>
                  <DialogDescription className="mt-1.5 leading-relaxed">
                    {description}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setOpen(false)}>
                {t("button.cancel")}
              </Button>
              <Button
                variant="destructive"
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
