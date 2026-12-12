import { useEffect } from "react";
import { useLocation, useParams, useSearchParams } from "react-router";

export function useWorkspaceTab() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const tab = pathname.match(/^\/workspaces\/[^/]+\/(peers|sessions)\//)?.[1] ?? params.get("tab");
  return tab === "peers" || tab === "sessions" || tab === "conclusions" ? tab : "overview";
}

export function useResourceLink() {
  const { wid = "default" } = useParams();
  const { pathname, search } = useLocation();
  return (kind: "peers" | "sessions", id: string) => ({
    to: `/workspaces/${encodeURIComponent(wid)}/${kind}/${encodeURIComponent(id)}`,
    state: { from: pathname + search },
  });
}

export function useBrowseParams() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const raw = params.get("page");
  const page = raw && /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : 1;

  function update(key: string, value: string, replace = true) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace, state });
  }

  return {
    page,
    clearFilters: () => {
      const next = new URLSearchParams(params);
      next.delete("q");
      next.delete("observed");
      setParams(next, { replace: true, state });
    },
    setPage: (value: number, replace = false) =>
      update("page", value > 1 ? String(value) : "", replace),
    search: params.get("q") ?? "",
    setSearch: (value: string) => update("q", value),
    observedFilter: params.get("observed") ?? "",
    setObservedFilter: (value: string) => update("observed", value),
    sortOrder: params.get("sort") === "oldest" ? "oldest" : "newest",
    setSortOrder: (value: "oldest" | "newest") => update("sort", value === "oldest" ? value : ""),
  };
}

// A bookmark or a deletion can leave the requested page beyond the last one.
export function usePageBounds(page: number, pages?: number) {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  useEffect(() => {
    const last = pages === undefined ? page : Math.max(1, pages);
    const target = Math.min(page, last);
    const value = target > 1 ? String(target) : null;
    if (params.get("page") === value) return;
    const next = new URLSearchParams(params);
    if (value) next.set("page", value);
    else next.delete("page");
    if (page > last) {
      next.delete("q");
      next.delete("observed");
    }
    setParams(next, { replace: true, state });
  }, [page, pages, params, setParams, state]);
}
