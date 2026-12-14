import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Copy,
  Folder,
  Hash,
  Lightbulb,
  MessageSquare,
  RefreshCw,
  SearchX,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { BulkActionBar } from "@/components/shared/BulkActionBar";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { type FilterChip, FilterSummaryBar } from "@/components/shared/FilterSummaryBar";
import { ItemActionsMenu } from "@/components/shared/ItemActionsMenu";
import { ListPagination } from "@/components/shared/ListPagination";
import { SearchBox } from "@/components/shared/SearchBox";
import { TableRowSkeleton } from "@/components/shared/Skeletons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { scopeName, useBrowseParams, usePageBounds, useResourceLink } from "@/lib/navigation";
import { usePageSelection } from "@/lib/selection";
import { cn } from "@/lib/utils";
import { useBatchDeleteConclusions, useConclusionList, useDeleteConclusion } from "./hooks";

async function copyText(text: string, successLabel: string) {
  try {
    await navigator.clipboard?.writeText(text);
    toast.success(successLabel);
  } catch {
    // Ignore clipboard unavailability.
  }
}

export function ConclusionsPage() {
  const { wid = "default" } = useParams();
  const link = useResourceLink();
  const {
    page,
    setPage,
    search,
    setSearch,
    observedFilter,
    setObservedFilter,
    sortOrder,
    setSortOrder,
    clearFilters,
  } = useBrowseParams();
  const { t } = useTranslation("conclusions");
  const { t: tp } = useTranslation("peers");
  const { t: tc } = useTranslation("common");

  const { data, isLoading, isFetching, blockingError, error, refetch } = useConclusionList(
    wid,
    page,
    50,
  );
  const deleteMutation = useDeleteConclusion(wid);
  const batchDeleteMutation = useBatchDeleteConclusions(wid);
  const isMutating = deleteMutation.isPending || batchDeleteMutation.isPending;

  const conclusions = data?.items ?? [];
  usePageBounds(page, data?.pages);

  const displayConclusions = useMemo(() => {
    let filtered = conclusions;
    if (search) {
      filtered = filtered.filter((c) => c.content?.toLowerCase().includes(search.toLowerCase()));
    }
    if (observedFilter) {
      filtered = filtered.filter((c) => c.observedId === observedFilter);
    }
    return [...filtered].sort((a, b) => {
      const dateA = new Date(a.createdAt ?? 0).getTime();
      const dateB = new Date(b.createdAt ?? 0).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });
  }, [conclusions, search, observedFilter, sortOrder]);

  const visibleIds = useMemo(() => displayConclusions.map((c) => c.id), [displayConclusions]);
  const selection = usePageSelection(visibleIds);
  const batchDeletingSet = useMemo(
    () => new Set(batchDeleteMutation.isPending ? (batchDeleteMutation.variables ?? []) : []),
    [batchDeleteMutation.isPending, batchDeleteMutation.variables],
  );

  const observedPeers = useMemo(() => {
    const set = new Set(conclusions.map((c) => c.observedId).filter(Boolean));
    if (observedFilter) set.add(observedFilter);
    return Array.from(set);
  }, [conclusions, observedFilter]);

  const filterChips: FilterChip[] = [];
  if (search) {
    filterChips.push({ key: "q", label: `"${search}"`, onRemove: () => setSearch("") });
  }
  if (observedFilter) {
    filterChips.push({
      key: "observed",
      label: t("observed", { id: observedFilter }),
      onRemove: () => setObservedFilter(""),
    });
  }

  const copySelectedContent = () => {
    const selectedSet = new Set(selection.selectedIds);
    const text = displayConclusions
      .filter((c) => selectedSet.has(c.id))
      .map((c) => c.content)
      .filter(Boolean)
      .join("\n\n");
    return copyText(text, tc("button.copied"));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[var(--color-text-primary)]">
          {t("title")}
        </h1>
        <p className="mt-1 font-mono text-xs text-[var(--color-text-muted)]">
          {t("workspace", { wid })}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          {displayConclusions.length > 0 && (
            <div className="inline-flex h-[34px] items-center gap-2 px-1 text-[13px] font-medium text-[var(--color-text-secondary)]">
              <Checkbox
                checked={
                  selection.allSelected ? true : selection.someSelected ? "indeterminate" : false
                }
                onCheckedChange={selection.toggleAll}
                aria-label={tc("selection.selectAll")}
                disabled={isMutating}
              />
              <button
                type="button"
                disabled={isMutating}
                onClick={selection.toggleAll}
                className="text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)] disabled:opacity-50"
              >
                {tc("selection.selectAll")}
              </button>
            </div>
          )}
          <SearchBox
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
            placeholder={t("searchPlaceholder")}
            className="sm:max-w-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]">
              <Users className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
              <span>
                {observedFilter ? t("observed", { id: observedFilter }) : t("filter.allPeers")}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="max-w-[90vw] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto [overflow-wrap:anywhere]"
            >
              <DropdownMenuItem
                onClick={() => setObservedFilter("")}
                className="flex items-center justify-between"
              >
                {t("filter.allPeers")}
                {!observedFilter && <Check className="h-3.5 w-3.5 text-[var(--color-primary)]" />}
              </DropdownMenuItem>
              {observedPeers.map((peer) => (
                <DropdownMenuItem
                  key={peer}
                  onClick={() => setObservedFilter(peer)}
                  className="flex items-center justify-between"
                >
                  <span className="font-mono text-xs">{peer}</span>
                  {observedFilter === peer && (
                    <Check className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger className="flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]">
              <ArrowUpDown className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
              <span>
                {t("filter.sort", {
                  order: sortOrder === "newest" ? t("filter.newest") : t("filter.oldest"),
                })}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setSortOrder("newest")}
                className="flex items-center justify-between"
              >
                {t("filter.newest")}
                {sortOrder === "newest" && (
                  <Check className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setSortOrder("oldest")}
                className="flex items-center justify-between"
              >
                {t("filter.oldest")}
                {sortOrder === "oldest" && (
                  <Check className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={tc("button.refresh")}
            title={tc("button.refresh")}
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-8 w-8 shrink-0"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      {!isLoading && !blockingError && conclusions.length > 0 && (
        <FilterSummaryBar
          shown={displayConclusions.length}
          total={conclusions.length}
          page={page}
          chips={filterChips}
          onClearAll={clearFilters}
        />
      )}

      <BulkActionBar
        count={selection.selectedCount}
        onClear={selection.clear}
        copyLabel={tc("selection.copyContent")}
        onCopy={copySelectedContent}
        deleteAction={{
          title: t("batchDeleteTitle", { count: selection.selectedCount }),
          description: t("batchDeleteDesc", { count: selection.selectedCount }),
          pending: isMutating,
          onConfirm: () => {
            const ids = [...selection.selectedIds];
            batchDeleteMutation.mutate(ids, {
              onSuccess: (result) => {
                if (result.deleted.length > 0) selection.remove(result.deleted);
              },
            });
          },
        }}
      />

      {isLoading ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5">
          <TableRowSkeleton rows={6} />
        </div>
      ) : blockingError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : conclusions.length > 0 && displayConclusions.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={t("noSearchResults", { query: search || observedFilter })}
          description={tc("empty.filterHint")}
          action={{ label: tc("button.clear"), onClick: clearFilters }}
        />
      ) : displayConclusions.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title={t("noConclusions")}
          description={t("noConclusionsDesc")}
        />
      ) : (
        <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border-light)]">
          {displayConclusions.map((c) => {
            const isDeleting =
              (deleteMutation.isPending && deleteMutation.variables === c.id) ||
              batchDeletingSet.has(c.id);
            const selected = selection.isSelected(c.id);
            return (
              <div
                key={c.id}
                data-state={selected ? "selected" : undefined}
                className={cn(
                  "px-5 py-4 transition-colors",
                  selected
                    ? "bg-[var(--color-primary-light)]"
                    : "hover:bg-[var(--color-bg-canvas)]",
                  isDeleting && "opacity-55",
                )}
              >
                <div className="flex items-start gap-3.5">
                  <Checkbox
                    checked={selected}
                    onCheckedChange={() => selection.toggle(c.id)}
                    aria-label={tc("selection.selectItem", { id: c.id })}
                    disabled={isMutating}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">
                      {c.content}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
                      <Link
                        className="inline-flex items-center font-medium text-[var(--color-primary)] break-all hover:underline"
                        {...link("peers", c.observerId)}
                      >
                        {scopeName(c.observerId) ? (
                          <>
                            <Folder aria-hidden className="mr-1 h-3 w-3 shrink-0" />
                            {t("observer", {
                              id: tp("scope.observer", { name: scopeName(c.observerId) }),
                            })}
                          </>
                        ) : (
                          t("observer", { id: c.observerId })
                        )}
                      </Link>
                      <span aria-hidden="true" className="text-[var(--color-border-strong)]">
                        ·
                      </span>
                      <Link
                        className="text-[var(--color-text-secondary)] break-all hover:text-[var(--color-text-primary)] hover:underline"
                        {...link("peers", c.observedId)}
                      >
                        {t("observed", { id: c.observedId })}
                      </Link>
                      {c.sessionId && (
                        <>
                          <span aria-hidden="true" className="text-[var(--color-border-strong)]">
                            ·
                          </span>
                          <Link
                            className="inline-flex items-center gap-1 text-[var(--color-text-muted)] break-all hover:text-[var(--color-primary)] hover:underline"
                            {...link("sessions", c.sessionId)}
                          >
                            <MessageSquare className="h-3 w-3 shrink-0" />
                            {t("session", { id: c.sessionId })}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                  <ItemActionsMenu
                    disabled={isMutating}
                    loading={isDeleting}
                    items={[
                      {
                        key: "copy-content",
                        label: tc("actions.copyContent"),
                        icon: Copy,
                        onSelect: () => void copyText(c.content ?? "", tc("button.copied")),
                      },
                      {
                        key: "copy-id",
                        label: tc("actions.copyId"),
                        icon: Hash,
                        onSelect: () => void copyText(c.id, tc("button.copied")),
                      },
                      { kind: "separator", key: "sep-1" },
                      {
                        key: "delete",
                        label: tc("button.delete"),
                        icon: Trash2,
                        destructive: true,
                        disabled: isMutating,
                        confirm: {
                          title: t("deleteConfirmTitle"),
                          description: t("deleteConfirmDesc"),
                          onConfirm: () =>
                            deleteMutation.mutate(c.id, {
                              onSuccess: () => selection.remove([c.id]),
                            }),
                        },
                      },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
      <ListPagination page={page} pages={data?.pages} onChange={setPage} />
    </div>
  );
}
