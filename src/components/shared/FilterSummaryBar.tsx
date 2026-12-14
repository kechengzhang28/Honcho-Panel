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
      className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--color-text-primary)]">
          {t("filter.showingPage", { shown, total, page })}
        </span>
        <span className="text-[11px] text-[var(--color-text-muted)]">
          · {t("filter.pageScope")}
        </span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onRemove}
            className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] bg-[var(--color-primary-light)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--color-primary)] transition-colors hover:bg-indigo-100"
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
