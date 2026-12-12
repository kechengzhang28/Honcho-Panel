import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";

interface BackLinkProps {
  href: string;
  children: string;
}

export function BackLink({ href, children }: BackLinkProps) {
  const { t } = useTranslation("common");
  const { state } = useLocation();
  const navigate = useNavigate();
  const from = state?.from;
  const internal = typeof from === "string" && from.startsWith("/workspaces/");
  return (
    <Link
      to={internal ? from : href}
      onClick={(event) => {
        if (
          !internal ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        navigate(-1);
      }}
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
    >
      <ArrowLeft className="h-4 w-4" />
      {internal && !from.startsWith(href) ? t("button.back") : children}
    </Link>
  );
}
