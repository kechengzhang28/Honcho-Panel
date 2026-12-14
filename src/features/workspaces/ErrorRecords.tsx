import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, CircleAlert } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { ListPagination } from "@/components/shared/ListPagination";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSessionList } from "@/features/sessions/hooks";
import { useResourceLink } from "@/lib/navigation";
import { keys } from "@/lib/queryKeys";
import type { useQueueStatus } from "./hooks";

type Queue = NonNullable<ReturnType<typeof useQueueStatus>["data"]>;
const pageSize = 5;

function FailureHint() {
  const { t } = useTranslation("overview");
  const id = useId();
  const [visible, setVisible] = useState<"preview" | "clicked" | null>(null);
  return (
    <button
      type="button"
      className="relative grid size-6 shrink-0 cursor-help place-items-center rounded-[var(--radius-xs)] text-[var(--color-destructive)] transition-colors hover:bg-[var(--color-destructive-soft)]"
      aria-label={t("queue.failed")}
      aria-describedby={visible ? id : undefined}
      onClick={() => setVisible((v) => (v === "clicked" ? null : "clicked"))}
      onMouseEnter={() => setVisible("preview")}
      onMouseLeave={() => setVisible(null)}
      onFocus={() => setVisible("preview")}
      onBlur={() => setVisible(null)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setVisible(null);
      }}
    >
      <CircleAlert className="size-3.5" aria-hidden="true" />
      {visible && (
        <span
          id={id}
          role="tooltip"
          className="absolute right-0 top-full z-10 w-64 max-w-[60vw] pt-1.5 text-left"
        >
          <span className="block rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-bg-inverted)] px-3 py-2 text-xs leading-5 text-[var(--color-text-inverted)] shadow-[var(--shadow-popover)]">
            {t("queue.failureHint")}
          </span>
        </span>
      )}
    </button>
  );
}

export function ErrorRecords({
  wid,
  queue,
  recent,
}: {
  wid: string;
  queue: Queue;
  recent: ReturnType<typeof useSessionList>;
}) {
  const { t } = useTranslation("overview");
  const { t: tc } = useTranslation("common");
  const link = useResourceLink();
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const failures = queue.sessionFailures;
  const pages = Math.ceil(failures.length / pageSize);
  const requested = Number(params.get("errorPage"));
  const page =
    Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, pages || 1) : 1;
  const rows = failures.slice((page - 1) * pageSize, page * pageSize);
  const unlinked =
    (queue.failedWorkUnits ?? 0) - failures.reduce((sum, row) => sum + row.failed, 0);
  function changePage(next: number) {
    const query = new URLSearchParams(params);
    if (next === 1) query.delete("errorPage");
    else query.set("errorPage", String(next));
    setParams(query, { replace: true });
  }
  // The queue uses internal UIDs. Only navigate with a verified public ID.
  const [lookup, setLookup] = useState({ page: 1, known: new Map<string, string>() });
  const ids = new Map(lookup.known);
  for (const s of recent.data?.items ?? []) ids.set(s.uid ?? s.id, s.id);
  const needsLookup =
    !!recent.data &&
    recent.data.total > recent.data.items.length &&
    rows.some((s) => !ids.has(s.uid));
  const extra = useSessionList(wid, lookup.page, 100, needsLookup);
  for (const s of extra.data?.items ?? []) ids.set(s.uid ?? s.id, s.id);
  const unresolved = rows.some((s) => !ids.has(s.uid));
  function restartLookup() {
    if (!needsLookup) {
      void recent.refetch();
      return;
    }
    void client.invalidateQueries({
      queryKey: keys.sessions.listsBySize(wid, 100),
      refetchType: "none",
    });
    if (lookup.page === 1) void extra.refetch();
    setLookup({ page: 1, known: new Map() });
  }
  return (
    <section aria-label={t("errors.title")}>
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[var(--color-border-light)] py-3.5">
          <CardTitle className="text-sm">{t("errors.title")}</CardTitle>
          {((queue.failedWorkUnits ?? 0) > 0 || failures.length > 0) && <FailureHint />}
        </CardHeader>
        <CardContent className="p-0">
          {unlinked > 0 ? (
            <p className="px-5 py-4 text-[13px] text-[var(--color-text-secondary)]">
              {t("errors.unlinked", { total: unlinked })}
            </p>
          ) : (
            failures.length === 0 && (
              <p className="px-5 py-4 text-[13px] text-[var(--color-text-secondary)]">
                {t(queue.failedWorkUnits === 0 ? "errors.empty" : "errors.unavailable")}
              </p>
            )
          )}
          {rows.length > 0 && (
            <ul className="divide-y divide-[var(--color-border-light)]">
              {rows.map((s) => {
                const id = ids.get(s.uid);
                return (
                  <li
                    key={s.uid}
                    className={
                      id
                        ? "group relative flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-[var(--color-bg-canvas)]"
                        : "flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                    }
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-destructive)]"
                      />
                      {id ? (
                        <Link
                          {...link("sessions", id)}
                          title={id}
                          className="truncate font-mono text-[13px] font-medium text-[var(--color-text-primary)] after:absolute after:inset-0 group-hover:text-[var(--color-primary)]"
                        >
                          {id}
                        </Link>
                      ) : (
                        <span className="truncate font-mono text-xs text-[var(--color-text-muted)]">
                          UID · {s.uid}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="whitespace-nowrap font-mono text-xs font-medium tabular-nums text-[var(--color-destructive)]">
                        {t("errors.failed", { total: s.failed })}
                      </span>
                      {id && (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-primary)]" />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {recent.data && unresolved && (
            <div className="border-t border-[var(--color-border-light)] px-5 py-2.5 text-xs text-[var(--color-text-secondary)]">
              {(needsLookup ? extra.isFetching : recent.isFetching) ? (
                tc("status.loading")
              ) : needsLookup && extra.isError ? (
                <button type="button" className="underline" onClick={() => extra.refetch()}>
                  {t("errors.retry")}
                </button>
              ) : needsLookup && lookup.page < (extra.data?.pages ?? 0) ? (
                <button
                  type="button"
                  className="underline"
                  onClick={() => setLookup({ page: lookup.page + 1, known: ids })}
                >
                  {t("errors.more")}
                </button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <span>{t("errors.notFound")}</span>
                  <button type="button" className="underline" onClick={restartLookup}>
                    {tc("button.retry")}
                  </button>
                </div>
              )}
            </div>
          )}
          {pages > 1 && (
            <div className="border-t border-[var(--color-border-light)] px-5 py-3">
              <ListPagination page={page} pages={pages} onChange={changePage} />
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
