import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

interface FilterSummaryBarProps {
  shown: number;
  total: number;
  page: number;
  chips: FilterChip[];
  onClearAll?: () => void;
}

export function FilterSummaryBar({ shown, total, page, chips, onClearAll }: FilterSummaryBarProps) {
  const { t } = useTranslation("common");
  if (chips.length === 0) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium tabular-nums text-[var(--color-text-primary)]">
          {t("filter.showingPage", { shown, total, page })}
        </span>
        <span className="rounded-full bg-[var(--color-bg-muted)] px-2 py-0.5 text-[11px] text-[var(--color-text-muted)]">
          {t("filter.pageScope")}
        </span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onRemove}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--color-primary-border)] bg-[var(--color-primary-light)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--color-primary)] transition-colors hover:bg-indigo-100"
          >
            <span className="max-w-48 truncate">{chip.label}</span>
            <X className="h-3 w-3 shrink-0" />
          </button>
        ))}
      </div>
      {onClearAll && chips.length > 1 && (
        <button
          type="button"
          onClick={onClearAll}
          className="font-medium text-[var(--color-primary)] hover:underline"
        >
          {t("button.clear")}
        </button>
      )}
    </div>
  );
}
