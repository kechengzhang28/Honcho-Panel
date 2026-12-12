import { Calendar, SearchX, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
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
import { useDeleteSession, useSessionList } from "./hooks";

export function SessionListPage() {
  const { wid = "default" } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { t, i18n } = useTranslation("sessions");
  const { t: tc } = useTranslation("common");

  const { data, isLoading, blockingError, error, refetch } = useSessionList(wid, page);
  const deleteMutation = useDeleteSession(wid);

  const sessions = data?.items ?? [];
  const totalPages = data?.pages ?? 1;

  useEffect(() => {
    if (data && page > Math.max(1, totalPages)) {
      setPage(Math.max(1, totalPages));
      setSearch("");
    }
  }, [data, page, totalPages]);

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
            description=""
          />
        ) : (
          <EmptyState icon={Calendar} title={t("noSessions")} description={t("noSessionsDesc")} />
        )
      ) : (
        <>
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
                    <Link
                      to={`/workspaces/${wid}/sessions/${s.id}`}
                      className="hover:text-[var(--color-primary)]"
                    >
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
                        onClick={() => navigate(`/workspaces/${wid}/sessions/${s.id}`)}
                      >
                        {tc("button.view")}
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

          {totalPages > 1 && !search && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-[var(--color-text-secondary)]">
                {tc("pagination.pageOf", { page, total: totalPages })}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  {tc("button.previous")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {tc("button.next")}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
