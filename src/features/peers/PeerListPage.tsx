import {
  Copy,
  FileText,
  Folder,
  IdCard,
  MessageCircle,
  RefreshCw,
  SearchX,
  Users,
} from "lucide-react";
import type { MouseEvent } from "react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { BulkActionBar } from "@/components/shared/BulkActionBar";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { FilterSummaryBar } from "@/components/shared/FilterSummaryBar";
import { ItemActionsMenu } from "@/components/shared/ItemActionsMenu";
import { ListPagination } from "@/components/shared/ListPagination";
import { SearchBox } from "@/components/shared/SearchBox";
import { TableRowSkeleton } from "@/components/shared/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useBrowseParams, usePageBounds, useResourceLink } from "@/lib/navigation";
import { usePageSelection } from "@/lib/selection";
import { cn } from "@/lib/utils";
import { usePeerList, useScopeList } from "./hooks";

function shouldIgnoreRowClick(event: MouseEvent<HTMLTableRowElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return true;
  }
  if (window.getSelection()?.toString()) return true;
  return Boolean(
    (event.target as HTMLElement | null)?.closest(
      "a, button, input, [role='button'], [role='checkbox']",
    ),
  );
}

async function copyText(text: string, successLabel: string) {
  try {
    await navigator.clipboard?.writeText(text);
    toast.success(successLabel);
  } catch {
    // Ignore clipboard unavailability.
  }
}

export function PeerListPage() {
  const { wid = "default" } = useParams();
  const navigate = useNavigate();
  const link = useResourceLink();
  const { page, setPage, search, setSearch, showScopes, setShowScopes } = useBrowseParams();
  const { t, i18n } = useTranslation("peers");
  const { t: tc } = useTranslation("common");

  const regular = usePeerList(wid, page);
  const scopes = useScopeList(wid, page, showScopes);
  const isLoading = regular.isLoading || (showScopes && scopes.isLoading);
  const isFetching = regular.isFetching || (showScopes && scopes.isFetching);
  const blockingError = regular.blockingError || (showScopes && scopes.blockingError);
  const peers = useMemo(
    () => [
      ...(regular.data?.items ?? []).map((p) => ({ ...p, kind: "peer" as const, name: p.id })),
      ...(showScopes ? (scopes.data?.items ?? []) : []).map((s) => ({
        ...s,
        kind: "scope" as const,
      })),
    ],
    [regular.data, scopes.data, showScopes],
  );
  const pages = showScopes
    ? Math.max(regular.data?.pages ?? 0, scopes.data?.pages ?? 0)
    : regular.data?.pages;
  usePageBounds(page, isLoading || blockingError ? undefined : pages);

  const filtered = useMemo(
    () => (search ? peers.filter((p) => p.id.toLowerCase().includes(search.toLowerCase())) : peers),
    [peers, search],
  );
  const visibleIds = useMemo(() => filtered.map((p) => p.id), [filtered]);
  const selection = usePageSelection(visibleIds);

  const filterChips = search
    ? [{ key: "q", label: `"${search}"`, onRemove: () => setSearch("") }]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {t("workspace", { wid })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <SearchBox
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
            placeholder={t("search")}
            className="sm:w-72"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={tc("button.refresh")}
            title={tc("button.refresh")}
            onClick={() => {
              void regular.refetch();
              if (showScopes) void scopes.refetch();
            }}
            disabled={isFetching}
            className="h-9 w-9 shrink-0"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      <div className="inline-flex h-9 w-fit items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[13px] font-medium text-[var(--color-text-primary)] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-canvas)]">
        <Checkbox
          checked={showScopes}
          onCheckedChange={() => setShowScopes(!showScopes)}
          aria-label={t("scope.show")}
        />
        <button
          type="button"
          onClick={() => setShowScopes(!showScopes)}
          className="text-[13px] font-medium text-[var(--color-text-primary)]"
        >
          {t("scope.show")}
        </button>
      </div>
      {regular.blockingError && (
        <ErrorState error={regular.error} onRetry={() => regular.refetch()} />
      )}
      {showScopes && scopes.blockingError && (
        <ErrorState
          title={t("scope.loadFailed")}
          error={scopes.error}
          onRetry={() => scopes.refetch()}
        />
      )}
      {!isLoading && peers.length > 0 && (
        <FilterSummaryBar
          shown={filtered.length}
          total={peers.length}
          page={page}
          chips={filterChips}
        />
      )}

      <BulkActionBar
        count={selection.selectedCount}
        onClear={selection.clear}
        copyLabel={tc("selection.copyIds")}
        onCopy={() => copyText(selection.selectedIds.join("\n"), tc("button.copied"))}
      />

      {isLoading ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 shadow-[var(--shadow-card)]">
          <TableRowSkeleton rows={6} />
        </div>
      ) : blockingError && peers.length === 0 ? null : filtered.length === 0 ? (
        peers.length > 0 ? (
          <EmptyState
            icon={SearchX}
            title={t("noSearchResults", { query: search })}
            description={tc("empty.filterHint")}
            action={{ label: tc("button.clear"), onClick: () => setSearch("") }}
          />
        ) : (
          <EmptyState icon={Users} title={t("noPeers")} description={t("noPeersDesc")} />
        )
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10">
                <Checkbox
                  checked={
                    selection.allSelected ? true : selection.someSelected ? "indeterminate" : false
                  }
                  onCheckedChange={selection.toggleAll}
                  aria-label={tc("selection.selectAll")}
                />
              </TableHead>
              <TableHead>{t("id")}</TableHead>
              <TableHead className="w-40">{tc("table.column.created")}</TableHead>
              <TableHead className="w-16 text-right">{tc("table.column.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((peer) => {
              const initials = Array.from(peer.id || "?")
                .slice(0, 2)
                .join("")
                .toUpperCase();
              const target = link("peers", peer.id);
              const selected = selection.isSelected(peer.id);
              return (
                <TableRow
                  key={`${peer.kind}:${peer.id}`}
                  data-state={selected ? "selected" : undefined}
                  onClick={(event) => {
                    if (!shouldIgnoreRowClick(event)) {
                      navigate(target.to, { state: target.state });
                    }
                  }}
                  className="cursor-pointer"
                >
                  <TableCell className="w-10">
                    <Checkbox
                      checked={selected}
                      onCheckedChange={() => selection.toggle(peer.id)}
                      aria-label={tc("selection.selectItem", { id: peer.id })}
                    />
                  </TableCell>
                  <TableCell className="max-sm:flex-1 font-mono text-[13px] font-medium">
                    <Link
                      title={peer.id}
                      {...target}
                      className="inline-flex items-center gap-2.5 text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-primary)]"
                    >
                      {peer.kind === "scope" ? (
                        <Folder
                          aria-hidden
                          className="h-5 w-7 shrink-0 text-[var(--color-primary)]"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary-border)] bg-[var(--color-primary-light)] font-sans text-[11px] font-semibold text-[var(--color-primary)]"
                        >
                          {initials}
                        </span>
                      )}
                      <span>{peer.name}</span>
                      {peer.kind === "scope" && <Badge>{t("scope.label")}</Badge>}
                    </Link>
                  </TableCell>
                  <TableCell className="sm:w-40 whitespace-nowrap text-[13px] tabular-nums text-[var(--color-text-secondary)]">
                    {peer.createdAt
                      ? new Date(peer.createdAt).toLocaleDateString(i18n.language)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {peer.kind === "scope" ? (
                      <ItemActionsMenu
                        items={[
                          {
                            key: "detail",
                            label: tc("button.view"),
                            icon: Folder,
                            onSelect: () => navigate(target.to, { state: target.state }),
                          },
                          {
                            key: "copy",
                            label: tc("actions.copyId"),
                            icon: Copy,
                            onSelect: () => void copyText(peer.id, tc("button.copied")),
                          },
                        ]}
                      />
                    ) : (
                      <ItemActionsMenu
                        items={[
                          {
                            key: "repr",
                            label: t("tabs.representation"),
                            icon: FileText,
                            onSelect: () => navigate(target.to, { state: target.state }),
                          },
                          {
                            key: "card",
                            label: t("tabs.card"),
                            icon: IdCard,
                            onSelect: () =>
                              navigate(`${target.to}?view=card`, { state: target.state }),
                          },
                          {
                            key: "chat",
                            label: t("tabs.chat"),
                            icon: MessageCircle,
                            onSelect: () =>
                              navigate(`${target.to}?view=chat`, { state: target.state }),
                          },
                          { kind: "separator", key: "sep-1" },
                          {
                            key: "copy",
                            label: tc("actions.copyId"),
                            icon: Copy,
                            onSelect: () => void copyText(peer.id, tc("button.copied")),
                          },
                        ]}
                      />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      <ListPagination page={page} pages={pages} onChange={setPage} />
    </div>
  );
}
