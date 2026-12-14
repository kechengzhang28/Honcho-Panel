import { Check, Minus } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface CheckboxProps {
  id?: string;
  checked: boolean | "indeterminate";
  onCheckedChange: () => void;
  "aria-label": string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  id,
  checked,
  onCheckedChange,
  "aria-label": ariaLabel,
  disabled = false,
  className,
}: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isActive = checked === true || checked === "indeterminate";

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = checked === "indeterminate";
    }
  }, [checked]);

  return (
    <span
      className={cn("relative inline-flex h-4 w-4 shrink-0 items-center justify-center", className)}
    >
      <input
        id={id}
        ref={inputRef}
        type="checkbox"
        checked={checked === true}
        aria-checked={checked === "indeterminate" ? "mixed" : checked}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={(event) => event.stopPropagation()}
        onChange={onCheckedChange}
        className="peer absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-flex h-4 w-4 items-center justify-center rounded-[var(--radius-xs)] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-primary)]/30 peer-disabled:opacity-50",
          isActive
            ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
            : "border-[var(--color-border-strong)] bg-[var(--color-bg)] peer-hover:border-[var(--color-primary)]",
        )}
      >
        {checked === "indeterminate" ? (
          <Minus className="h-3 w-3 stroke-[2.5]" />
        ) : checked ? (
          <Check className="h-3 w-3 stroke-[2.5]" />
        ) : null}
      </span>
    </span>
  );
}
