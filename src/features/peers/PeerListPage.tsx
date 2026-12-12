import { SearchX, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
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
import { usePeerList } from "./hooks";

export function PeerListPage() {
  const { wid = "default" } = useParams();
  const link = useResourceLink();
  const { page, setPage, search, setSearch } = useBrowseParams();
  const { t, i18n } = useTranslation("peers");
  const { t: tc } = useTranslation("common");

  const { data, isLoading, blockingError, error, refetch } = usePeerList(wid, page);

  const peers = data?.items ?? [];
  usePageBounds(page, data?.pages);

  const filtered = search
    ? peers.filter((p) => p.id.toLowerCase().includes(search.toLowerCase()))
    : peers;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{t("workspace", { wid })}</p>
      </div>

      <SearchBox
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t("search")}
      />

      {isLoading ? (
        <div className="space-y-3">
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
              <TableHead className="w-36">{tc("table.column.created")}</TableHead>
              <TableHead className="w-20 text-center">{tc("table.column.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((peer) => (
              <TableRow key={peer.id}>
                <TableCell className="font-mono text-sm">
                  <Link {...link("peers", peer.id)} className="hover:text-[var(--color-primary)]">
                    {peer.id}
                  </Link>
                </TableCell>
                <TableCell className="sm:w-36 whitespace-nowrap text-sm text-[var(--color-text-secondary)]">
                  {peer.createdAt
                    ? new Date(peer.createdAt).toLocaleDateString(i18n.language)
                    : "—"}
                </TableCell>
                <TableCell className="text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="hover:text-[var(--color-primary)]"
                    asChild
                  >
                    <Link {...link("peers", peer.id)}>{tc("button.view")}</Link>
                  </Button>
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
