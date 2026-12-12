import { AlertTriangle } from "lucide-react";
import { Component } from "react";
import { Button } from "@/components/ui/button";
import i18n from "@/i18n";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg-canvas)] p-6">
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-8 text-center shadow-[var(--shadow-card)]">
            <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--color-destructive-border)] bg-[var(--color-destructive-soft)]">
              <AlertTriangle className="h-5 w-5 text-[var(--color-destructive)]" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                {i18n.t("error.somethingWentWrong")}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {this.state.error?.message ?? i18n.t("error.unexpectedError")}
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
            >
              {i18n.t("button.reload")}
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
