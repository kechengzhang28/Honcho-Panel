import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import i18n from "@/i18n";

export async function copyText(text: string, successLabel?: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast.error(i18n.t("common:error.copyFailed"));
    return false;
  }
  if (successLabel) toast.success(successLabel);
  return true;
}

export function useCopyFeedback(onCopy?: () => Promise<boolean>) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = async () => {
    if (!onCopy) return;
    const success = await onCopy();
    setCopied(success);
    if (timer.current) clearTimeout(timer.current);
    if (success) timer.current = setTimeout(() => setCopied(false), 1800);
  };
  return { copied, handleCopy };
}
