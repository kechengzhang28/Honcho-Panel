import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  label?: string;
  showLabel?: boolean;
  className?: string;
}

export function CopyButton({ value, label, showLabel = false, className }: CopyButtonProps) {
  const { t } = useTranslation("common");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API can be unavailable in non-secure contexts.
    }
  };

  const accessibleLabel = copied ? t("button.copied") : (label ?? t("button.copy"));

  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? "sm" : "icon"}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      onClick={() => void handleCopy()}
      className={cn(
        showLabel
          ? "h-7 gap-1.5 px-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          : "h-7 w-7 text-[var(--color-text-muted)]",
        copied && "text-[var(--color-success)] hover:text-[var(--color-success)]",
        className,
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {showLabel && <span>{copied ? t("button.copied") : (label ?? t("button.copy"))}</span>}
    </Button>
  );
}
