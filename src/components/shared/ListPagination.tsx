import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function ListPagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages?: number;
  onChange: (page: number) => void;
}) {
  const { t } = useTranslation("common");
  if (!pages || pages <= 1) return null;
  return (
    <div className="flex flex-wrap gap-2 items-center justify-between pt-1">
      <p className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
        {t("pagination.pageOf", { page, total: pages })}
      </p>
      <div className="flex gap-1">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          {t("button.previous")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          {t("button.next")}
        </Button>
      </div>
    </div>
  );
}
