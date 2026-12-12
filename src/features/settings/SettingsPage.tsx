import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useInRouterContext } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import i18n from "@/i18n";
import { configureApiUrl, getApiAddress, isApiOrigin, useApiAddress } from "@/lib/honcho";
import { cn } from "@/lib/utils";
import { type ConnectionFailure, useConnectionTest } from "./hooks";

function getFailureDetail(
  failure: ConnectionFailure | null,
  t: ReturnType<typeof useTranslation<"settings">>["t"],
) {
  if (!failure) return null;
  switch (failure.reason) {
    case "timeout":
      return t("errorDetail.timeout");
    case "http":
      return t("errorDetail.http", { status: failure.status ?? 0 });
    case "network":
      return t("errorDetail.network");
    case "health":
      return t("errorDetail.health");
    case "invalid":
      return null;
  }
}

export function SettingsPage() {
  const { t } = useTranslation("settings");
  const { t: tc } = useTranslation("common");
  const inRouter = useInRouterContext();
  const apiUrl = useApiAddress();
  const { isTesting, isConnected, failure, test, reset } = useConnectionTest();

  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(apiUrl);
  const [validated, setValidated] = useState(() => !isApiOrigin(apiUrl));
  const url = draft.trim();
  const invalid = validated && !isApiOrigin(url);
  const normalizedDraft = isApiOrigin(url) ? new URL(url).origin : url;
  const isDirty = normalizedDraft !== apiUrl;
  const failureDetail = getFailureDetail(failure, t);

  function submit(action: "test" | "save") {
    setValidated(true);
    if (!isApiOrigin(url)) {
      input.current?.focus();
      return;
    }
    if (action === "test") {
      void test(url);
      return;
    }
    const origin = new URL(url).origin;
    try {
      configureApiUrl(origin);
    } catch {
      toast.error(t("saveFailed"));
      return;
    }
    toast.success(t("saved", { url: origin }), {
      id: "api-address",
      duration: 10000,
      action:
        origin !== apiUrl && isApiOrigin(apiUrl)
          ? {
              label: t("undo"),
              onClick: () => {
                // A different tab may already have selected another server.
                try {
                  if (getApiAddress() === origin) configureApiUrl(apiUrl);
                } catch {
                  toast.error(t("saveFailed"));
                }
              },
            }
          : undefined,
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]">
          {t("title")}
        </h1>
        {inRouter && (
          <Button variant="outline" size="sm" asChild>
            <Link to="/">
              {t("openWorkspace")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        )}
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 shadow-[var(--shadow-card)] space-y-5">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-[-0.01em] text-[var(--color-text-primary)]">
            {t("apiTitle")}
          </h2>
          <p className="text-[13px] text-[var(--color-text-secondary)]">{t("apiDesc")}</p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit("save");
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="api-url"
              className="text-[13px] font-medium text-[var(--color-text-primary)]"
            >
              {t("apiUrlLabel")}
            </label>
            <div className="relative">
              <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
              <Input
                id="api-url"
                ref={input}
                name="url"
                value={draft}
                aria-invalid={invalid}
                aria-describedby={invalid ? "address-error" : undefined}
                onChange={(event) => {
                  reset();
                  setDraft(event.target.value);
                }}
                placeholder={t("apiUrlPlaceholder")}
                className="h-10 pl-9.5 font-mono text-[13px]"
              />
            </div>
            {invalid && (
              <p
                id="address-error"
                role="alert"
                className="text-[13px] text-[var(--color-destructive)]"
              >
                {t("invalidApiUrl")}
              </p>
            )}
          </div>

          {isConnected !== null && (
            <div
              role="status"
              className={cn(
                "flex items-start gap-2.5 rounded-[var(--radius-sm)] border px-3.5 py-2.5 text-[13px]",
                isConnected
                  ? "border-[var(--color-success-border)] bg-[var(--color-success-soft)] text-[var(--color-success)]"
                  : "border-[var(--color-destructive-border)] bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]",
              )}
            >
              <span
                className={cn(
                  "mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full",
                  isConnected ? "bg-[var(--color-success)]" : "bg-[var(--color-destructive)]",
                )}
              />
              <div className="space-y-0.5">
                <p className="font-medium">
                  {isConnected ? t("connected") : t("disconnected", { url })}
                </p>
                {!isConnected && failureDetail && (
                  <p className="text-xs opacity-90">{failureDetail}</p>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => submit("test")}
              disabled={isTesting}
            >
              {isTesting && <Loader2 className="h-4 w-4 animate-spin" />}
              {tc("button.test")}
            </Button>
            <Button type="submit" disabled={!isDirty && isApiOrigin(apiUrl)}>
              {tc("button.save")}
            </Button>
            {isDirty && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  reset();
                  setDraft(apiUrl);
                  setValidated(!isApiOrigin(apiUrl));
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {tc("button.reset")}
              </Button>
            )}
          </div>
        </form>
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 shadow-[var(--shadow-card)] space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-[-0.01em] text-[var(--color-text-primary)]">
            {t("languageTitle")}
          </h2>
          <p className="text-[13px] text-[var(--color-text-secondary)]">{t("languageDesc")}</p>
        </div>
        <LanguageSwitcher />
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 shadow-[var(--shadow-card)] space-y-1">
        <h2 className="pb-2 text-base font-semibold tracking-[-0.01em] text-[var(--color-text-primary)]">
          {t("aboutTitle")}
        </h2>
        <div className="divide-y divide-[var(--color-border-light)]">
          <div className="flex flex-wrap gap-2 items-center justify-between py-2.5">
            <span className="text-[13px] text-[var(--color-text-secondary)]">
              {t("versionLabel")}
            </span>
            <span className="font-mono text-[13px] text-[var(--color-text-primary)]">
              {__APP_VERSION__}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 items-center justify-between py-2.5">
            <span className="text-[13px] text-[var(--color-text-secondary)]">
              {t("licenseLabel")}
            </span>
            <span className="text-[13px] text-[var(--color-text-primary)]">MIT</span>
          </div>
          <div className="flex flex-wrap gap-2 items-center justify-between pt-2.5">
            <span className="text-[13px] text-[var(--color-text-secondary)]">
              {t("repositoryLabel")}
            </span>
            <a
              href="https://github.com/kechengzhang28/Honcho-Panel"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-primary)] hover:underline"
            >
              {t("openGitHub")}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

const languages = [
  { code: "en", label: "English" },
  { code: "zh-CN", label: "中文" },
];

function LanguageSwitcher() {
  const current = i18n.language;

  const activeLang =
    languages.find((l) => l.code === (current === "zh-CN" ? "zh-CN" : "en")) ?? languages[0];

  const handleChange = (code: string) => {
    i18n.changeLanguage(code);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-9 w-56 max-w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[13px] font-medium text-[var(--color-text-primary)] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-canvas)]">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[var(--color-text-muted)]" />
          <span>{activeLang.label}</span>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleChange(lang.code)}
            className="flex items-center justify-between"
          >
            <span>{lang.label}</span>
            {current === lang.code && <Check className="h-4 w-4 text-[var(--color-primary)]" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
