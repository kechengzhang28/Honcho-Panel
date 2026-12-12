import { Calendar, Copy, ExternalLink, RefreshCw, SearchX, Trash2 } from "lucide-react";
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
import { useBatchDeleteSessions, useDeleteSession, useSessionList } from "./hooks";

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

export function SessionListPage() {
  const { wid = "default" } = useParams();
  const navigate = useNavigate();
  const link = useResourceLink();
  const { page, setPage, search, setSearch } = useBrowseParams();
  const { t, i18n } = useTranslation("sessions");
  const { t: tc } = useTranslation("common");

  const { data, isLoading, isFetching, blockingError, error, refetch } = useSessionList(wid, page);
  const deleteMutation = useDeleteSession(wid);
  const batchDeleteMutation = useBatchDeleteSessions(wid);
  const isMutating = deleteMutation.isPending || batchDeleteMutation.isPending;

  const sessions = data?.items ?? [];
  usePageBounds(page, data?.pages);

  const filtered = useMemo(
    () =>
      search ? sessions.filter((s) => s.id.toLowerCase().includes(search.toLowerCase())) : sessions,
    [sessions, search],
  );
  const visibleIds = useMemo(() => filtered.map((s) => s.id), [filtered]);
  const selection = usePageSelection(visibleIds);
  const batchDeletingSet = useMemo(
    () => new Set(batchDeleteMutation.isPending ? (batchDeleteMutation.variables ?? []) : []),
    [batchDeleteMutation.isPending, batchDeleteMutation.variables],
  );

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
            placeholder={t("searchPlaceholder")}
            className="sm:w-72"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={tc("button.refresh")}
            title={tc("button.refresh")}
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9 w-9 shrink-0"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      {!isLoading && !blockingError && sessions.length > 0 && (
        <FilterSummaryBar
          shown={filtered.length}
          total={sessions.length}
          page={page}
          chips={filterChips}
        />
      )}

      <BulkActionBar
        count={selection.selectedCount}
        onClear={selection.clear}
        copyLabel={tc("selection.copyIds")}
        onCopy={() => copyText(selection.selectedIds.join("\n"), tc("button.copied"))}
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
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 shadow-[var(--shadow-card)]">
          <TableRowSkeleton rows={6} />
        </div>
      ) : blockingError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : filtered.length === 0 ? (
        sessions.length > 0 ? (
          <EmptyState
            icon={SearchX}
            title={t("noSearchResults", { query: search })}
            description={tc("empty.filterHint")}
            action={{ label: tc("button.clear"), onClick: () => setSearch("") }}
          />
        ) : (
          <EmptyState icon={Calendar} title={t("noSessions")} description={t("noSessionsDesc")} />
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
                  disabled={isMutating}
                />
              </TableHead>
              <TableHead>{t("id")}</TableHead>
              <TableHead className="w-40">{tc("table.column.created")}</TableHead>
              <TableHead className="w-28">{tc("table.column.status")}</TableHead>
              <TableHead className="w-16 text-right">{tc("table.column.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => {
              const active = s.isActive ?? false;
              const isDeleting =
                (deleteMutation.isPending && deleteMutation.variables === s.id) ||
                batchDeletingSet.has(s.id);
              const selected = selection.isSelected(s.id);
              const target = link("sessions", s.id);
              return (
                <TableRow
                  key={s.id}
                  data-state={selected ? "selected" : undefined}
                  onClick={(event) => {
                    if (!isDeleting && !shouldIgnoreRowClick(event)) {
                      navigate(target.to, { state: target.state });
                    }
                  }}
                  className={cn("cursor-pointer", isDeleting && "opacity-55")}
                >
                  <TableCell className="w-10">
                    <Checkbox
                      checked={selected}
                      onCheckedChange={() => selection.toggle(s.id)}
                      aria-label={tc("selection.selectItem", { id: s.id })}
                      disabled={isMutating}
                    />
                  </TableCell>
                  <TableCell className="max-sm:flex-1 font-mono text-[13px] font-medium">
                    <Link
                      {...target}
                      className="text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-primary)]"
                    >
                      {s.id}
                    </Link>
                  </TableCell>
                  <TableCell className="sm:w-40 whitespace-nowrap text-[13px] tabular-nums text-[var(--color-text-secondary)]">
                    {s.createdAt ? new Date(s.createdAt).toLocaleDateString(i18n.language) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={active ? "success" : "secondary"}>
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? "bg-[var(--color-success)]" : "bg-[var(--color-text-subtle)]"
                        }`}
                      />
                      {active ? tc("status.active") : tc("status.inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <ItemActionsMenu
                      disabled={isMutating}
                      loading={isDeleting}
                      items={[
                        {
                          key: "view",
                          label: tc("actions.viewDetails"),
                          icon: ExternalLink,
                          onSelect: () => navigate(target.to, { state: target.state }),
                        },
                        {
                          key: "copy",
                          label: tc("actions.copyId"),
                          icon: Copy,
                          onSelect: () => void copyText(s.id, tc("button.copied")),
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
                            description: t("deleteConfirmDesc", { id: s.id }),
                            onConfirm: () =>
                              deleteMutation.mutate(s.id, {
                                onSuccess: () => selection.remove([s.id]),
                              }),
                          },
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      <ListPagination page={page} pages={data?.pages} onChange={setPage} />
    </div>
  );
}
