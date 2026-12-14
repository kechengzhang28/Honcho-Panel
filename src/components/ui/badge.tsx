import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] px-1.5 py-0.5 font-mono text-[11px] font-medium leading-4 transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[var(--color-primary-light)] text-[var(--color-primary)]",
        success: "bg-[var(--color-success-soft)] text-[var(--color-success)]",
        warning: "bg-[var(--color-warning-soft)] text-[var(--color-warning)]",
        destructive: "bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]",
        secondary: "bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]",
        outline: "border border-[var(--color-border)] text-[var(--color-text-secondary)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
