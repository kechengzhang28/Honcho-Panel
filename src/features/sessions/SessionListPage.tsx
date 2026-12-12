import { Calendar, SearchX, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{t("workspace", { wid })}</p>
      </div>

      <SearchBox
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t("searchPlaceholder")}
      />

      {isLoading ? (
        <div className="space-y-3">
          <TableRowSkeleton rows={6} />
        </div>
      ) : blockingError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : filtered.length === 0 ? (
        search ? (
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
              <TableHead className="w-36">{tc("table.column.created")}</TableHead>
              <TableHead className="w-24 text-center">{tc("table.column.status")}</TableHead>
              <TableHead className="w-24 text-center">{tc("table.column.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-mono text-sm">
                  <Link {...link("sessions", s.id)} className="hover:text-[var(--color-primary)]">
                    {s.id}
                  </Link>
                </TableCell>
                <TableCell className="w-36 text-sm text-[var(--color-text-secondary)]">
                  {s.createdAt ? new Date(s.createdAt).toLocaleDateString(i18n.language) : "—"}
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={(s.isActive ?? false) ? "success" : "secondary"}>
                    {(s.isActive ?? false) ? tc("status.active") : tc("status.inactive")}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="hover:text-[var(--color-primary)]"
                      asChild
                    >
                      <Link {...link("sessions", s.id)}>{tc("button.view")}</Link>
                    </Button>
                    <ConfirmDialog
                      title={t("deleteConfirmTitle")}
                      description={t("deleteConfirmDesc", { id: s.id })}
                      onConfirm={() => deleteMutation.mutate(s.id)}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={tc("button.delete")}
                        className="hover:text-[var(--color-destructive)]"
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </ConfirmDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <ListPagination page={page} pages={data?.pages} onChange={setPage} />
    </div>
  );
}
