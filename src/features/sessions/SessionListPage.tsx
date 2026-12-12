import { Calendar, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { ListPagination } from "@/components/shared/ListPagination";
import { SearchBox } from "@/components/shared/SearchBox";
import { TableRowSkeleton } from "@/components/shared/Skeletons";
import { Badge } from "@/components/ui/badge";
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
import { useDeleteSession, useSessionList } from "./hooks";

export function SessionListPage() {
  const { wid = "default" } = useParams();
  const link = useResourceLink();
  const { page, setPage, search, setSearch } = useBrowseParams();
  const { t, i18n } = useTranslation("sessions");
  const { t: tc } = useTranslation("common");

  const { data, isLoading, blockingError, error, refetch } = useSessionList(wid, page);
  const deleteMutation = useDeleteSession(wid);

  const sessions = data?.items ?? [];
  usePageBounds(page, data?.pages);

  const filtered = search
    ? sessions.filter((s) => s.id.toLowerCase().includes(search.toLowerCase()))
    : sessions;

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

        <SearchBox
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="sm:max-w-xs"
        />
      </div>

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
              <TableHead>{t("id")}</TableHead>
              <TableHead className="w-40">{tc("table.column.created")}</TableHead>
              <TableHead className="w-28">{tc("table.column.status")}</TableHead>
              <TableHead className="w-28 text-right">{tc("table.column.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => {
              const active = s.isActive ?? false;
              return (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-[13px] font-medium">
                    <Link
                      {...link("sessions", s.id)}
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
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)]"
                        asChild
                      >
                        <Link {...link("sessions", s.id)}>{tc("button.view")}</Link>
                      </Button>
                      <DeleteButton
                        title={t("deleteConfirmTitle")}
                        description={t("deleteConfirmDesc", { id: s.id })}
                        onConfirm={() => deleteMutation.mutate(s.id)}
                        disabled={deleteMutation.isPending}
                      />
                    </div>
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
