import type { LucideIcon } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  error?: unknown;
  onRetry?: () => void;
}

export function ErrorState({
  title,
  description,
  icon: Icon = AlertTriangle,
  error,
  onRetry,
}: ErrorStateProps) {
  const { t } = useTranslation("common");
  const msg = description ?? (error ? getErrorMessage(error) : t("error.unexpectedError"));

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-destructive-border)] bg-[var(--color-bg)] px-6 py-12 text-center shadow-[var(--shadow-card)]">
      <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--color-destructive-border)] bg-[var(--color-destructive-soft)]">
        <Icon className="h-5 w-5 text-[var(--color-destructive)]" />
      </div>
      <div className="space-y-1">
        <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
          {title ?? t("error.somethingWentWrong")}
        </h3>
        <p
          role="alert"
          className="max-w-sm text-sm leading-relaxed text-[var(--color-text-secondary)]"
        >
          {msg}
        </p>
      </div>
      {onRetry && (
        <Button variant="default" size="sm" className="mt-1" onClick={onRetry}>
          {t("button.retry")}
        </Button>
      )}
    </div>
  );
}
