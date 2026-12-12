import { ChevronRight, RefreshCw, SearchX, Users } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { FilterSummaryBar } from "@/components/shared/FilterSummaryBar";
import { ListPagination } from "@/components/shared/ListPagination";
import { SearchBox } from "@/components/shared/SearchBox";
import { TableRowSkeleton } from "@/components/shared/Skeletons";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useBrowseParams, usePageBounds, useResourceLink } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { usePeerList } from "./hooks";

function shouldIgnoreRowClick(event: MouseEvent<HTMLTableRowElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return true;
  }
  if (window.getSelection()?.toString()) return true;
  return Boolean(
    (event.target as HTMLElement | null)?.closest("a, button, input, [role='button']"),
  );
}

export function PeerListPage() {
  const { wid = "default" } = useParams();
  const navigate = useNavigate();
  const link = useResourceLink();
  const { page, setPage, search, setSearch } = useBrowseParams();
  const { t, i18n } = useTranslation("peers");
  const { t: tc } = useTranslation("common");

  const { data, isLoading, isFetching, blockingError, error, refetch } = usePeerList(wid, page);

  const peers = data?.items ?? [];
  usePageBounds(page, data?.pages);

  const filtered = search
    ? peers.filter((p) => p.id.toLowerCase().includes(search.toLowerCase()))
    : peers;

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
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9 w-9 shrink-0"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      {!isLoading && !blockingError && peers.length > 0 && (
        <FilterSummaryBar
          shown={filtered.length}
          total={peers.length}
          page={page}
          chips={filterChips}
        />
      )}

      {isLoading ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 shadow-[var(--shadow-card)]">
          <TableRowSkeleton rows={6} />
        </div>
      ) : blockingError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : filtered.length === 0 ? (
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
              <TableHead>{t("id")}</TableHead>
              <TableHead className="w-40">{tc("table.column.created")}</TableHead>
              <TableHead className="w-24 text-right">{tc("table.column.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((peer) => {
              const initials = Array.from(peer.id || "?")
                .slice(0, 2)
                .join("")
                .toUpperCase();
              const target = link("peers", peer.id);
              return (
                <TableRow
                  key={peer.id}
                  onClick={(event) => {
                    if (!shouldIgnoreRowClick(event)) {
                      navigate(target.to, { state: target.state });
                    }
                  }}
                  className="cursor-pointer"
                >
                  <TableCell className="font-mono text-[13px] font-medium">
                    <Link
                      {...target}
                      className="inline-flex items-center gap-2.5 text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-primary)]"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary-border)] bg-[var(--color-primary-light)] font-sans text-[11px] font-semibold text-[var(--color-primary)]"
                      >
                        {initials}
                      </span>
                      <span>{peer.id}</span>
                    </Link>
                  </TableCell>
                  <TableCell className="sm:w-40 whitespace-nowrap text-[13px] tabular-nums text-[var(--color-text-secondary)]">
                    {peer.createdAt
                      ? new Date(peer.createdAt).toLocaleDateString(i18n.language)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)]"
                      asChild
                    >
                      <Link {...target}>
                        {tc("button.view")}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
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
