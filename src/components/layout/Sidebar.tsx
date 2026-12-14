import { useQueryClient } from "@tanstack/react-query";
import {
  BrainCircuit,
  Calendar,
  Check,
  ChevronsUpDown,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  Settings,
  Users,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useWorkspaceNavigation } from "@/features/workspaces/hooks";
import { useApiAddress } from "@/lib/honcho";
import { useWorkspaceTab } from "@/lib/navigation";
import { keys } from "@/lib/queryKeys";
import { cn } from "@/lib/utils";

const navItems = [
  { tab: "overview", icon: LayoutDashboard, key: "overview" as const },
  { tab: "peers", icon: Users, key: "peers" as const },
  { tab: "sessions", icon: Calendar, key: "sessions" as const },
  { tab: "conclusions", icon: Lightbulb, key: "conclusions" as const },
];

export function Sidebar() {
  const { wid } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const prevWid = useRef(wid);
  const { t } = useTranslation("common");

  const currentTab = useWorkspaceTab();
  const isWorkspaceRoute = location.pathname.startsWith("/workspaces");
  const isSettingsRoute = location.pathname === "/settings";

  const { query, selected: currentWorkspace } = useWorkspaceNavigation();
  const { data: workspaces, isLoading: loadingWorkspaces, blockingError, refetch } = query;
  const connection = query.isError
    ? t("status.disconnected")
    : query.isSuccess
      ? t("status.connected")
      : t("status.loading");
  const apiAddress = useApiAddress();
  const apiHost = (() => {
    try {
      return new URL(apiAddress).host;
    } catch {
      return apiAddress;
    }
  })();

  useEffect(() => {
    if (prevWid.current && prevWid.current !== wid) {
      queryClient.removeQueries({ queryKey: keys.workspace(prevWid.current) });
    }
    prevWid.current = wid;
  }, [wid, queryClient]);

  return (
    <aside className="flex w-14 shrink-0 flex-col md:w-60 border-r border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
      <Link
        to={
          currentWorkspace
            ? `/workspaces/${encodeURIComponent(currentWorkspace)}?tab=overview`
            : "/"
        }
        className="flex h-14 items-center justify-center md:justify-start gap-2.5 border-b border-[var(--color-border)] px-3 md:px-4 transition-colors hover:bg-[var(--color-bg-hover)]/60"
      >
        <div
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-white"
        >
          <BrainCircuit className="size-[18px]" />
        </div>
        <div className="sr-only md:not-sr-only min-w-0">
          <div className="truncate font-mono text-[13px] font-semibold tracking-[-0.01em] text-[var(--color-text-primary)]">
            {t("sidebar.brand")}
          </div>
        </div>
      </Link>

      <div className="p-1.5 md:p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            title={currentWorkspace}
            className="flex h-[34px] w-full items-center justify-center md:justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 md:px-2.5 text-left text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/25"
          >
            <div className="flex min-w-0 items-center gap-2">
              {loadingWorkspaces ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--color-primary)]" />
              ) : (
                <>
                  <Layers aria-hidden="true" className="size-4 shrink-0 md:hidden" />
                  <span
                    aria-hidden="true"
                    className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)] md:block"
                  />
                </>
              )}
              <span className="sr-only md:not-sr-only md:truncate font-mono">
                {currentWorkspace ??
                  (loadingWorkspaces
                    ? t("status.loading")
                    : blockingError
                      ? t("error.workspaces")
                      : t("empty.noWorkspaces"))}
              </span>
            </div>
            <ChevronsUpDown className="hidden md:block h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-56 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto"
          >
            {loadingWorkspaces ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--color-text-muted)]" />
              </div>
            ) : blockingError ? (
              <DropdownMenuItem onClick={() => refetch()}>
                {t("error.workspaces")} · {t("button.retry")}
              </DropdownMenuItem>
            ) : workspaces && workspaces.length > 0 ? (
              workspaces.map((ws) => (
                <DropdownMenuItem
                  key={ws}
                  onClick={() =>
                    navigate(`/workspaces/${encodeURIComponent(ws)}?tab=${currentTab}`)
                  }
                  className="flex items-center justify-between"
                >
                  <span className="truncate font-mono text-xs">{ws}</span>
                  {ws === currentWorkspace && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                  )}
                </DropdownMenuItem>
              ))
            ) : (
              <DropdownMenuItem disabled>{t("empty.noWorkspaces")}</DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ScrollArea className="flex-1 px-1.5 md:px-3 py-1">
        <nav className="flex flex-col gap-0.5">
          {navItems.map((item) => {
            const isActive = isWorkspaceRoute && currentTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                title={t(`sidebar.${item.key}`)}
                disabled={!currentWorkspace}
                aria-current={isActive ? "page" : undefined}
                onClick={() =>
                  currentWorkspace &&
                  navigate(`/workspaces/${encodeURIComponent(currentWorkspace)}?tab=${item.tab}`)
                }
                className={cn(
                  "relative flex h-[34px] w-full items-center justify-center md:justify-start gap-2.5 rounded-[var(--radius-sm)] px-2.5 text-[13px] transition-colors disabled:pointer-events-none disabled:opacity-45",
                  isActive
                    ? "bg-[var(--color-primary-light)]/75 font-medium text-[var(--color-primary)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]",
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[var(--color-primary)]"
                  />
                )}
                <item.icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)]",
                  )}
                />
                <span className="sr-only md:not-sr-only">{t(`sidebar.${item.key}`)}</span>
              </button>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="space-y-1.5 border-t border-[var(--color-border)] p-1.5 md:p-3">
        <div
          role="status"
          title={`${connection} · ${apiAddress}`}
          className="flex items-center justify-center gap-2 px-2 py-0.5 text-[11px] text-[var(--color-text-muted)] md:justify-start"
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              query.isError
                ? "bg-[var(--color-destructive)]"
                : query.isSuccess
                  ? "bg-[var(--color-success)]"
                  : "bg-[var(--color-text-muted)]",
            )}
          />
          <span className="sr-only">{connection}</span>
          <span className="sr-only md:not-sr-only md:truncate font-mono">{apiHost}</span>
        </div>
        <button
          type="button"
          title={t("sidebar.settings")}
          aria-current={isSettingsRoute ? "page" : undefined}
          onClick={() => navigate("/settings")}
          className={cn(
            "relative flex h-[34px] w-full items-center justify-center md:justify-start gap-2.5 rounded-[var(--radius-sm)] px-2.5 text-[13px] transition-colors",
            isSettingsRoute
              ? "bg-[var(--color-primary-light)]/75 font-medium text-[var(--color-primary)]"
              : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]",
          )}
        >
          {isSettingsRoute && (
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[var(--color-primary)]"
            />
          )}
          <Settings
            className={cn(
              "h-4 w-4 shrink-0",
              isSettingsRoute ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)]",
            )}
          />
          <span className="sr-only md:not-sr-only">{t("sidebar.settings")}</span>
        </button>
      </div>
    </aside>
  );
}
