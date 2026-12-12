import { ConnectionError, HonchoError, TimeoutError } from "@honcho-ai/sdk";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import i18n from "@/i18n";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error instanceof TimeoutError) return i18n.t("error.timeout");
    if (error instanceof HonchoError && error.status > 0) {
      const status = `HTTP ${error.status}`;
      return error.message && error.message !== status ? `${status}: ${error.message}` : status;
    }
    if (error instanceof ConnectionError || error.message === "Failed to fetch") {
      return i18n.t("error.cannotReach");
    }
    return error.message;
  }
  return i18n.t("error.unexpectedError");
}
