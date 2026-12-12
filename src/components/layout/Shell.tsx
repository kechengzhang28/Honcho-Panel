import { type Query, useQueryClient } from "@tanstack/react-query";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation, useNavigationType, useParams } from "react-router";
import { isTransient } from "@/lib/HonchoProvider";
import { Sidebar } from "./Sidebar";

function failedRefresh(query: Query) {
  return query.isActive() && query.state.data !== undefined && isTransient(query.state.error);
}

function RefreshNotice() {
  const client = useQueryClient();
  const cache = client.getQueryCache();
  const { t } = useTranslation("common");
  const failed = useSyncExternalStore(cache.subscribe, () => cache.getAll().some(failedRefresh));
  if (!failed) return null;
  return (
    <div role="status" className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {t("error.refreshFailed")}
      <button
        type="button"
        className="ml-2 underline"
        onClick={() =>
          client.refetchQueries({ predicate: failedRefresh }, { cancelRefetch: false })
        }
      >
        {t("button.retry")}
      </button>
    </div>
  );
}

// The panel scrolls inside main, outside browser window scroll restoration.
function usePanelScroll() {
  const main = useRef<HTMLElement>(null);
  const positions = useRef(new Map<string, number>());
  const { key } = useLocation();
  const action = useNavigationType();

  useLayoutEffect(() => {
    const panel = main.current;
    if (!panel) return;
    const saved = positions.current;
    const offset = action === "POP" ? (saved.get(key) ?? 0) : 0;
    if (action !== "REPLACE") panel.scrollTop = offset;
    // Capture while the old rows still exist. A shorter route clamps scrollTop.
    const remember = () => saved.set(key, panel.scrollTop);
    saved.delete(key);
    remember();
    if (saved.size > 50) saved.delete(saved.keys().next().value ?? "");
    panel.addEventListener("scroll", remember);

    // When returning to an evicted page, wait for its rows to replace the skeleton.
    const content = panel.firstElementChild;
    if (!content || panel.scrollTop >= offset || typeof ResizeObserver === "undefined") {
      return () => panel.removeEventListener("scroll", remember);
    }
    const observer = new ResizeObserver(() => {
      panel.scrollTop = offset;
      if (panel.scrollTop >= offset) observer.disconnect();
    });
    observer.observe(content);
    const stop = () => observer.disconnect();
    panel.addEventListener("pointerdown", stop);
    panel.addEventListener("wheel", stop);
    panel.addEventListener("touchstart", stop);
    panel.addEventListener("keydown", stop);
    return () => {
      stop();
      panel.removeEventListener("pointerdown", stop);
      panel.removeEventListener("wheel", stop);
      panel.removeEventListener("touchstart", stop);
      panel.removeEventListener("keydown", stop);
      panel.removeEventListener("scroll", remember);
    };
  }, [key, action]);
  return main;
}

export function Shell() {
  const main = usePanelScroll();
  const { wid } = useParams();
  return (
    <div className="flex h-dvh">
      <Sidebar />
      <main
        ref={main}
        className="min-w-0 flex-1 overflow-auto bg-[var(--color-bg)] p-3 sm:p-6 [overflow-wrap:anywhere]"
      >
        <div>
          <RefreshNotice />
          <Outlet key={wid} />
        </div>
      </main>
    </div>
  );
}
