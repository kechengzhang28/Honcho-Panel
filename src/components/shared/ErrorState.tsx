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
    <div className="flex flex-col items-center justify-center gap-4 py-20">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
        <Icon className="h-6 w-6 text-[var(--color-destructive)]" />
      </div>
      <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
        {title ?? t("error.somethingWentWrong")}
      </h3>
      <p role="alert" className="max-w-sm text-center text-sm text-[var(--color-text-secondary)]">
        {msg}
      </p>
      {onRetry && (
        <Button variant="default" size="sm" onClick={onRetry}>
          {t("button.retry")}
        </Button>
      )}
    </div>
  );
}
