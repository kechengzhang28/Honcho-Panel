import { ChevronRight, CircleAlert } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { ListPagination } from "@/components/shared/ListPagination";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSessionList } from "@/features/sessions/hooks";
import { useResourceLink } from "@/lib/navigation";
import type { useQueueStatus } from "./hooks";

type Queue = NonNullable<ReturnType<typeof useQueueStatus>["data"]>;
type Sessions = ReturnType<typeof useSessionList>["data"];
const pageSize = 5;

function FailureHint() {
  const { t } = useTranslation("overview");
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <button
      type="button"
      className="relative grid size-6 shrink-0 cursor-help place-items-center rounded-full text-[var(--color-destructive)]"
      aria-label={t("queue.failed")}
      aria-describedby={visible ? id : undefined}
      onClick={() => setVisible((v) => !v)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setVisible(false);
      }}
    >
      <CircleAlert className="size-4" aria-hidden="true" />
      {visible && (
        <span
          id={id}
          role="tooltip"
          className="absolute right-0 top-full z-10 w-64 max-w-[60vw] pt-1.5 text-left"
        >
          <span className="block rounded-md bg-[var(--color-text-primary)] px-3 py-2 text-xs leading-5 text-[var(--color-bg)] shadow-md">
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
  recent: Sessions;
}) {
  const { t } = useTranslation("overview");
  const { t: tc } = useTranslation("common");
  const link = useResourceLink();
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
  for (const s of recent?.items ?? []) ids.set(s.uid ?? s.id, s.id);
  const needsLookup =
    !!recent && recent.total > recent.items.length && rows.some((s) => !ids.has(s.uid));
  const extra = useSessionList(wid, lookup.page, 100, needsLookup);
  for (const s of extra.data?.items ?? []) ids.set(s.uid ?? s.id, s.id);
  const unresolved = rows.some((s) => !ids.has(s.uid));
  return (
    <section aria-label={t("errors.title")}>
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[var(--color-border-light)] py-4">
          <CardTitle>{t("errors.title")}</CardTitle>
          {((queue.failedWorkUnits ?? 0) > 0 || failures.length > 0) && <FailureHint />}
        </CardHeader>
        <CardContent className="pt-0">
          {unlinked > 0 ? (
            <p className="pt-4 text-sm text-[var(--color-text-secondary)]">
              {t("errors.unlinked", { total: unlinked })}
            </p>
          ) : (
            failures.length === 0 && (
              <p className="pt-4 text-sm text-[var(--color-text-secondary)]">
                {t(queue.failedWorkUnits === 0 ? "errors.empty" : "errors.unavailable")}
              </p>
            )
          )}
          <ul className="divide-y divide-[var(--color-border-light)]">
            {rows.map((s) => {
              const id = ids.get(s.uid);
              return (
                <li key={s.uid} className="flex items-center justify-between gap-3 py-3">
                  {id ? (
                    <Link
                      {...link("sessions", id)}
                      className="flex min-w-0 items-center gap-2 font-mono text-[13px] hover:text-[var(--color-primary)]"
                    >
                      <span className="truncate" title={id}>
                        {id}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    </Link>
                  ) : (
                    <span className="font-mono text-xs text-[var(--color-text-muted)]">
                      UID · {s.uid}
                    </span>
                  )}
                  <span className="shrink-0 text-xs font-medium tabular-nums text-[var(--color-destructive)]">
                    {t("errors.failed", { total: s.failed })}
                  </span>
                </li>
              );
            })}
          </ul>
          {needsLookup && unresolved && (
            <div className="pb-3 text-xs text-[var(--color-text-secondary)]">
              {extra.isLoading || extra.isFetching ? (
                tc("status.loading")
              ) : extra.blockingError ? (
                <button type="button" className="underline" onClick={() => extra.refetch()}>
                  {t("errors.retry")}
                </button>
              ) : (
                (lookup.page < (extra.data?.pages ?? 0) || lookup.page > 1) && (
                  <button
                    type="button"
                    className="underline"
                    onClick={() =>
                      setLookup({
                        page: lookup.page < (extra.data?.pages ?? 0) ? lookup.page + 1 : 1,
                        known: ids,
                      })
                    }
                  >
                    {t("errors.more")}
                  </button>
                )
              )}
            </div>
          )}
          <ListPagination page={page} pages={pages} onChange={changePage} />
        </CardContent>
      </Card>
    </section>
  );
}
