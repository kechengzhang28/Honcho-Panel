import { type LucideIcon, Search } from "lucide-react";
import type { ChangeEvent, KeyboardEvent } from "react";

interface SearchBoxProps {
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  icon?: LucideIcon;
  className?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

export function SearchBox({
  value,
  onChange,
  placeholder,
  icon: Icon = Search,
  className = "",
  onKeyDown,
}: SearchBoxProps) {
  return (
    <div
      className={`flex h-9 w-full max-w-sm items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 shadow-[var(--shadow-control)] transition-colors hover:border-[var(--color-border-strong)] focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/20 ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0 text-[var(--color-text-subtle)]" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="min-w-0 flex-1 border-none bg-transparent text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-subtle)]"
      />
    </div>
  );
}
