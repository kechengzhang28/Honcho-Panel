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

  const { query, selected: currentWorkspace } = useWorkspaceNavigation();
  const { data: workspaces, isLoading: loadingWorkspaces, blockingError, refetch } = query;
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
      queryClient.removeQueries({ queryKey: ["workspaces", prevWid.current] });
    }
    prevWid.current = wid;
  }, [wid, queryClient]);

  return (
    <aside className="flex w-14 shrink-0 flex-col md:w-62 border-r border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
      <Link
        to={
          currentWorkspace
            ? `/workspaces/${encodeURIComponent(currentWorkspace)}?tab=overview`
            : "/"
        }
        className="flex h-[60px] items-center justify-center md:justify-start gap-2.5 border-b border-[var(--color-border)] px-3 md:px-4 transition-colors hover:bg-[var(--color-bg-hover)]/60"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-white shadow-[0_1px_2px_rgba(79,70,229,0.3)]">
          <BrainCircuit className="h-[18px] w-[18px]" />
        </div>
        <div className="sr-only md:not-sr-only min-w-0">
          <div className="truncate text-sm font-semibold tracking-[-0.01em] text-[var(--color-text-primary)]">
            {t("sidebar.brand")}
          </div>
          <div
            title={apiAddress}
            className="truncate font-mono text-[11px] leading-tight text-[var(--color-text-muted)]"
          >
            {apiHost}
          </div>
        </div>
      </Link>

      <div className="p-1.5 md:p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            title={currentWorkspace}
            className="flex h-10 w-full items-center justify-center md:justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 md:px-3 text-left text-[13px] font-medium text-[var(--color-text-primary)] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/25"
          >
            <div className="flex min-w-0 items-center gap-2">
              {loadingWorkspaces ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--color-primary)]" />
              ) : (
                <Layers className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
              )}
              <span className="sr-only md:not-sr-only md:truncate">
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
                  <span className="truncate font-mono text-[13px]">{ws}</span>
                  {ws === currentWorkspace && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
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
        <nav className="flex flex-col gap-1">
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
                  "flex h-9 w-full items-center justify-center md:justify-start gap-2.5 rounded-[var(--radius-sm)] px-2.5 text-sm transition-colors disabled:pointer-events-none disabled:opacity-45",
                  isActive
                    ? "bg-[var(--color-primary-light)] text-[var(--color-primary)] font-medium"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]",
                )}
              >
                <item.icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0",
                    isActive ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)]",
                  )}
                />
                <span className="sr-only md:not-sr-only">{t(`sidebar.${item.key}`)}</span>
              </button>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="border-t border-[var(--color-border)] p-1.5 md:p-3">
        <button
          type="button"
          title={t("sidebar.settings")}
          onClick={() => navigate("/settings")}
          className={cn(
            "flex h-9 w-full items-center justify-center md:justify-start gap-2.5 rounded-[var(--radius-sm)] px-2.5 text-sm transition-colors",
            location.pathname === "/settings"
              ? "bg-[var(--color-primary-light)] text-[var(--color-primary)] font-medium"
              : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]",
          )}
        >
          <Settings
            className={cn(
              "h-[18px] w-[18px] shrink-0",
              location.pathname === "/settings"
                ? "text-[var(--color-primary)]"
                : "text-[var(--color-text-muted)]",
            )}
          />
          <span className="sr-only md:not-sr-only">{t("sidebar.settings")}</span>
        </button>
      </div>
    </aside>
  );
}
