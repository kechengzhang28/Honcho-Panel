import { AlertTriangle, Trash2 } from "lucide-react";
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
  onConfirm: () => void;
}

export function DeleteButton({ title, description, disabled, onConfirm }: DeleteButtonProps) {
  const { t } = useTranslation("common");
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        ref={trigger}
        variant="ghost"
        size="icon"
        aria-label={t("button.delete")}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="hover:text-[var(--color-destructive)]"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Trash2 className="h-4 w-4" />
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
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-muted)]">
                  <AlertTriangle className="h-5 w-5 text-[var(--color-destructive)]" />
                </div>
                <div>
                  <DialogTitle>{title}</DialogTitle>
                  <DialogDescription className="mt-1">{description}</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex justify-end gap-3 mt-2">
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
