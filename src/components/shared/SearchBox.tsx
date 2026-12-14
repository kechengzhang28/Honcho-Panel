import { type LucideIcon, Search, X } from "lucide-react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

interface SearchBoxProps {
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear?: () => void;
  placeholder?: string;
  icon?: LucideIcon;
  className?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

export function SearchBox({
  value,
  onChange,
  onClear,
  placeholder,
  icon: Icon = Search,
  className = "",
  onKeyDown,
}: SearchBoxProps) {
  const { t } = useTranslation("common");
  const inputRef = useRef<HTMLInputElement>(null);

  const clearValue = () => {
    if (onClear) {
      onClear();
    } else {
      onChange({ target: { value: "" } } as ChangeEvent<HTMLInputElement>);
    }
    inputRef.current?.focus();
  };

  return (
    <div
      className={`flex h-[34px] w-full max-w-sm items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 transition-colors hover:border-[var(--color-border-strong)] focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/20 ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            clearValue();
            return;
          }
          onKeyDown?.(e);
        }}
        placeholder={placeholder}
        className="min-w-0 flex-1 border-none bg-transparent text-[13px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-subtle)]"
      />
      {value && (
        <button
          type="button"
          aria-label={t("button.clear")}
          onClick={clearValue}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
