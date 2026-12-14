import { AlertTriangle, Loader2, type LucideIcon, MoreHorizontal } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface ConfirmSpec {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

export type ActionMenuEntry =
  | { kind: "separator"; key: string }
  | {
      kind?: "item";
      key: string;
      label: string;
      icon?: LucideIcon;
      destructive?: boolean;
      disabled?: boolean;
      onSelect?: () => void;
      confirm?: ConfirmSpec;
    };

interface ItemActionsMenuProps {
  items: ActionMenuEntry[];
  disabled?: boolean;
  loading?: boolean;
  label?: string;
}

export function ItemActionsMenu({
  items,
  disabled = false,
  loading = false,
  label,
}: ItemActionsMenuProps) {
  const { t } = useTranslation("common");
  const trigger = useRef<HTMLButtonElement>(null);
  const [confirmSpec, setConfirmSpec] = useState<ConfirmSpec | null>(null);
  const ariaLabel = label ?? t("table.column.actions");

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={ariaLabel}
            title={ariaLabel}
            disabled={disabled}
            onClick={(event) => event.stopPropagation()}
            className="h-7 w-7 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MoreHorizontal className="h-4 w-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-48"
          onClick={(event) => event.stopPropagation()}
        >
          {items.map((entry) => {
            if (entry.kind === "separator") {
              return <DropdownMenuSeparator key={entry.key} />;
            }
            const Icon = entry.icon;
            return (
              <DropdownMenuItem
                key={entry.key}
                disabled={entry.disabled}
                onSelect={() => {
                  if (entry.confirm) {
                    setConfirmSpec(entry.confirm);
                  } else {
                    entry.onSelect?.();
                  }
                }}
                className={cn(
                  entry.destructive &&
                    "text-[var(--color-destructive)] hover:bg-[var(--color-destructive-soft)] hover:text-[var(--color-destructive)] focus:bg-[var(--color-destructive-soft)] focus:text-[var(--color-destructive)]",
                )}
              >
                {Icon && (
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      entry.destructive
                        ? "text-[var(--color-destructive)]"
                        : "text-[var(--color-text-muted)]",
                    )}
                  />
                )}
                <span>{entry.label}</span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {confirmSpec && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setConfirmSpec(null);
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
                <span>{confirmSpec.title}</span>
              </DialogTitle>
              <DialogDescription>{confirmSpec.description}</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmSpec(null)}>
                {t("button.cancel")}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  const run = confirmSpec.onConfirm;
                  setConfirmSpec(null);
                  run();
                }}
              >
                {confirmSpec.confirmLabel ?? t("button.delete")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
