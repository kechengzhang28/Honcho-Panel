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
