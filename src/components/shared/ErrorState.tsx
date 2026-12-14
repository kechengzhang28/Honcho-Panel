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
    <div className="flex flex-col items-center justify-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-destructive-border)] bg-[var(--color-destructive-soft)]/60 px-6 py-10 text-center">
      <Icon className="h-5 w-5 text-[var(--color-destructive)]" />
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
          {title ?? t("error.somethingWentWrong")}
        </h3>
        <p
          role="alert"
          className="max-w-sm text-[13px] leading-relaxed text-[var(--color-text-secondary)]"
        >
          {msg}
        </p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-1" onClick={onRetry}>
          {t("button.retry")}
        </Button>
      )}
    </div>
  );
}
